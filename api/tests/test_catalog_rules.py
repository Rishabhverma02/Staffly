"""Matching projects to buyers, reading budgets, merging extracted projects, and the agent's project list."""

import pytest

from app.catalog.extraction import (
    ExtractedConfiguration,
    configurations_inr,
    merge_configurations,
    merge_points,
    name_key,
    normalize_status,
)
from app.catalog.matching import (
    LAKH,
    BuyerNeeds,
    Configuration,
    ProjectInfo,
    format_inr,
    match_projects,
    needs_from_answers,
    parse_budget_lakh,
    price_range,
    same_configuration,
)


def project(name, city, *configs, locality=None, **extra) -> ProjectInfo:
    """configs: ("2 BHK", 85) means a 2 BHK from 85 lakh."""
    return ProjectInfo(
        id=name,
        name=name,
        city=city,
        locality=locality,
        configurations=tuple(
            Configuration(label, price_min_inr=round(lakh * LAKH)) for label, lakh in configs
        ),
        **extra,
    )


MEADOWS = project("Green Meadows", "Pune", ("2 BHK", 85), ("3 BHK", 118), locality="Baner")
SKYLINE = project("Skyline", "Pune", ("1 BHK", 38), ("2 BHK", 45), locality="Wakad")
MARINA = project("Marina Bay", "Chennai", ("2 BHK", 42), locality="OMR")
CATALOG = [MEADOWS, SKYLINE, MARINA]


def fits(result) -> list[tuple[str, str]]:
    return [(m.project.name, m.fit) for m in result.matches]


# ---- Place and purpose -----------------------------------------------------------------------------


def test_a_home_buyer_sees_only_projects_in_their_city():
    result = match_projects(BuyerNeeds(city="Pune", purpose="living"), CATALOG)
    assert fits(result) == [("Skyline", "fits"), ("Green Meadows", "fits")]
    assert result.left_out == {"not in Pune": ["Marina Bay"]}


def test_an_investor_may_be_offered_another_city_after_the_home_city():
    result = match_projects(BuyerNeeds(city="Pune", purpose="investment"), CATALOG)
    assert fits(result) == [("Skyline", "fits"), ("Green Meadows", "fits"), ("Marina Bay", "other_city")]


def test_an_investor_who_said_no_to_other_cities_isnt_offered_them():
    needs = BuyerNeeds(city="Pune", purpose="investment", open_to_other_cities=False)
    assert ("Marina Bay", "other_city") not in fits(match_projects(needs, CATALOG))


def test_without_a_known_purpose_other_cities_are_left_out():
    assert "Marina Bay" not in [
        m.project.name for m in match_projects(BuyerNeeds(city="Pune"), CATALOG).matches
    ]


def test_city_names_match_whatever_the_spelling():
    assert fits(match_projects(BuyerNeeds(city=" pune ", purpose="living"), [MEADOWS])) == [
        ("Green Meadows", "fits")
    ]


def test_with_nothing_known_every_project_is_a_candidate():
    result = match_projects(BuyerNeeds(), CATALOG)
    assert {m.project.name for m in result.matches} == {"Green Meadows", "Skyline", "Marina Bay"}


# ---- Budget ----------------------------------------------------------------------------------------


def test_within_budget_fits_and_up_to_20_percent_more_is_a_stretch():
    needs = BuyerNeeds(city="Pune", purpose="living", budget_max_lakh=40)
    result = match_projects(needs, CATALOG, stretch_pct=20)
    assert fits(result) == [("Skyline", "fits")]  # the 1 BHK at 38 L fits
    assert [c.label for c in result.matches[0].configurations] == ["1 BHK"]

    needs = BuyerNeeds(city="Pune", purpose="living", budget_max_lakh=40, configuration="2 BHK")
    result = match_projects(needs, CATALOG, stretch_pct=20)
    assert fits(result) == [("Skyline", "stretch")]  # 45 L is 5 L above 40, within 20%
    assert result.matches[0].extra_lakh == 5
    assert result.left_out["over budget"] == ["Green Meadows"]  # 85 L is far above


def test_no_stretch_once_the_buyer_says_they_cant():
    needs = BuyerNeeds(
        city="Pune", purpose="living", budget_max_lakh=40, configuration="2 BHK", open_to_stretch=False
    )
    result = match_projects(needs, CATALOG, stretch_pct=20)
    assert result.matches == []
    assert result.left_out["over budget"] == ["Green Meadows", "Skyline"]


def test_without_a_stretch_allowance_only_the_budget_counts():
    needs = BuyerNeeds(budget_max_lakh=40, configuration="2 BHK")
    assert fits(match_projects(needs, CATALOG)) == []


def test_a_configuration_without_a_price_is_never_ruled_out_by_budget():
    unpriced = ProjectInfo(id="x", name="New Launch", city="Pune", configurations=(Configuration("2 BHK"),))
    assert fits(match_projects(BuyerNeeds(budget_max_lakh=30), [unpriced])) == [("New Launch", "fits")]


# ---- Configuration and order -----------------------------------------------------------------------


@pytest.mark.parametrize(
    ("wanted", "label", "same"),
    [
        ("3BHK", "3 BHK", True),
        ("3 bhk flat", "3 BHK", True),
        ("2", "2.5 BHK", False),
        ("Villa", "Villa", True),
    ],
)
def test_configurations_are_compared_sensibly(wanted, label, same):
    assert same_configuration(wanted, label) is same


def test_projects_without_the_wanted_configuration_are_left_out():
    result = match_projects(BuyerNeeds(configuration="3 BHK"), CATALOG)
    assert fits(result) == [("Green Meadows", "fits")]
    assert result.left_out["no 3 BHK"] == ["Skyline", "Marina Bay"]


def test_the_preferred_area_comes_first_and_at_most_three_are_given():
    more = [
        *CATALOG,
        project("Hill View", "Pune", ("2 BHK", 60)),
        project("Lake Side", "Pune", ("2 BHK", 70)),
    ]
    result = match_projects(BuyerNeeds(city="Pune", purpose="living", areas=["Baner"]), more)
    assert result.matches[0].project.name == "Green Meadows" and result.matches[0].preferred_area
    assert len(result.matches) == 3


# ---- Reading budgets and saved answers ---------------------------------------------------------------


@pytest.mark.parametrize(
    ("text", "lakh"),
    [
        ("40L", 40),
        ("40 lakh", 40),
        ("1.2 Cr", 120),
        ("50 se 80 lakh", 80),
        ("50-80 lakh", 80),
        ("80 lakh to 1 crore", 100),
        ("₹85,00,000", 85),
        ("1.5", 150),  # a bare small number is crores
        ("85", 85),  # a bare larger number is lakh
        ("budget nahi pata", None),
        (None, None),
    ],
)
def test_budgets_as_customers_write_them(text, lakh):
    assert parse_budget_lakh(text) == lakh


def test_needs_from_saved_answers():
    needs = needs_from_answers(
        {"budget": "40-45 L", "location": "Wakad", "config": "2BHK", "purpose": "rental income"}
    )
    assert needs == BuyerNeeds(
        areas=["Wakad"], budget_max_lakh=45, configuration="2BHK", purpose="investment"
    )
    assert needs_from_answers({"purpose": "khud rehne ke liye"}).purpose == "living"
    assert not needs_from_answers({}).known


def test_prices_read_like_indian_listings():
    assert [format_inr(8_500_000), format_inr(11_800_000), format_inr(10_000_000), format_inr(None)] == [
        "₹85 L",
        "₹1.18 Cr",
        "₹1 Cr",
        "price on request",
    ]
    assert (
        price_range(Configuration("3 BHK", price_min_inr=11_800_000, price_max_inr=13_000_000))
        == "₹1.18 Cr – ₹1.3 Cr"
    )
    assert price_range(Configuration("2 BHK", price_min_inr=8_500_000)) == "₹85 L"


# ---- Merging projects found in documents ------------------------------------------------------------


def test_found_configurations_are_stored_in_rupees():
    found = [
        ExtractedConfiguration(label=" 2 BHK ", carpet_sqft=780, price_min_lakh=92, price_max_lakh=85),
        ExtractedConfiguration(label="", price_min_lakh=1),
        ExtractedConfiguration(label="Villa", price_min_lakh=0),
    ]
    assert configurations_inr(found) == [
        {"label": "2 BHK", "carpetSqft": 780, "priceMinInr": 8_500_000, "priceMaxInr": 9_200_000},
        {"label": "Villa", "carpetSqft": None, "priceMinInr": None, "priceMaxInr": None},
    ]


def test_a_price_list_fills_in_a_brochures_configurations():
    brochure = [{"label": "3 BHK", "carpetSqft": 1100, "priceMinInr": None, "priceMaxInr": None}]
    prices = [
        {"label": "3BHK", "carpetSqft": None, "priceMinInr": 11_800_000, "priceMaxInr": 13_000_000},
        {"label": "2 BHK", "carpetSqft": None, "priceMinInr": 8_500_000, "priceMaxInr": None},
    ]
    assert merge_configurations(brochure, prices) == [
        {"label": "3 BHK", "carpetSqft": 1100, "priceMinInr": 11_800_000, "priceMaxInr": 13_000_000},
        prices[1],
    ]


def test_points_are_merged_without_repeats():
    assert merge_points(["Clubhouse and pool"], ["clubhouse and pool!", " Near IT park ", ""]) == [
        "Clubhouse and pool",
        "Near IT park",
    ]
    assert len(merge_points([], [f"point {i}" for i in range(20)])) == 8


@pytest.mark.parametrize(
    ("status", "normalized"),
    [
        ("Under Construction", "under_construction"),
        ("Ready to move", "ready"),
        ("New launch", "upcoming"),
        ("?", None),
    ],
)
def test_statuses_are_normalized(status, normalized):
    assert normalize_status(status) == normalized


def test_project_names_compare_loosely():
    assert name_key("Green Meadows") == name_key("GREEN-MEADOWS ") != name_key("Green Meadows 2")


# ---- The agent's project list ------------------------------------------------------------------------


def test_the_agent_is_told_how_each_project_fits():
    from app.agents.prompts import catalog_section

    catalog = {
        "projects": 3,
        "matches": [
            {
                "name": "Skyline",
                "city": "Pune",
                "locality": "Wakad",
                "status": "ready",
                "possession": None,
                "fit": "stretch",
                "extraLakh": 5.0,
                "configurations": [{"label": "2 BHK", "carpetSqft": 650, "price": "₹45 L"}],
                "highlights": ["Ready to move"],
                "investmentPoints": [],
            },
            {
                "name": "Marina Bay",
                "city": "Chennai",
                "locality": None,
                "status": "under construction",
                "possession": "Mar 2028",
                "fit": "other_city",
                "extraLakh": None,
                "configurations": [{"label": "2 BHK", "carpetSqft": None, "price": "₹42 L"}],
                "highlights": [],
                "investmentPoints": ["IT corridor rental demand"],
            },
        ],
        "leftOut": {"over budget": ["Green Meadows"]},
    }
    section = catalog_section("Sharma Realty", catalog, 20)
    assert "Sharma Realty has 3 projects" in section
    assert (
        "1. Skyline, Wakad, Pune: STRETCH: about 5 lakh above their budget. They haven't agreed to pay "
        "more: don't name or describe it yet." in section
    )
    assert "   2 BHK, 650 sq ft: ₹45 L" in section
    assert (
        "2. Marina Bay, Chennai: OTHER CITY, for an investor: first ask whether they'd consider investing "
        "in Chennai, without naming it." in section
    )
    assert "possession Mar 2028" in section and "For investors: IT corridor rental demand" in section
    assert "Nothing is within their budget" not in section  # Marina Bay is in budget, elsewhere
    assert "Not suitable (over budget), don't suggest: Green Meadows." in section


def test_no_project_list_means_no_section_and_no_selling_rules():
    from app.agents.prompts import agent_messages, catalog_section
    from app.core.templates import get_template

    assert catalog_section("Acme", None, 20) == "" and catalog_section("Acme", {"projects": 0}, 20) == ""
    args = dict(business="Acme", template=get_template("real-estate"), language="en", qualification={})
    history = [{"role": "user", "content": "Hi"}]
    assert "How to sell" not in agent_messages("sales", history=history, **args)[0]["content"]
    with_list = agent_messages("sales", history=history, catalog={"projects": 1, "matches": []}, **args)
    assert "How to sell, like a good property consultant" in with_list[0]["content"]
    assert "None of them suits what the customer has told you so far." in with_list[0]["content"]


def test_once_the_customer_agrees_the_agent_may_pitch_stretch_and_other_city_options():
    from app.agents.prompts import catalog_check, catalog_section

    stretch = {"name": "Skyline", "city": "Pune", "fit": "stretch", "extraLakh": 4.0}
    elsewhere = {"name": "Marina Bay", "city": "Chennai", "fit": "other_city", "extraLakh": None}
    asked = {"projects": 2, "matches": [stretch, elsewhere]}
    only_stretch = catalog_section("X", {"projects": 1, "matches": [stretch]}, 20)
    assert "Nothing is within their budget; the nearest option is about 4 lakh above it" in only_stretch
    assert catalog_check(asked) == (
        "\n7. It doesn't name or describe a STRETCH project (they haven't agreed to go above their "
        "budget) or an OTHER CITY project (they haven't agreed to another city)."
    )

    agreed = {**asked, "stretchAgreed": True, "otherCityAgreed": True}
    section = catalog_section("X", agreed, 20)
    assert "1. Skyline, Pune: STRETCH: about 4 lakh above their budget, and they agreed to look" in section
    assert "2. Marina Bay, Chennai: OTHER CITY, for an investor: they agreed to consider other" in section
    assert "Nothing is within their budget" not in section
    assert catalog_check(agreed) == "" and catalog_check(None) == ""


def test_hinglish_example_questions_are_only_shown_in_hindi_and_hinglish_chats():
    from app.agents.prompts import agent_messages
    from app.core.templates import get_template

    template = get_template("real-estate")
    example = next(f.question_hinglish for f in template.qualification_fields if f.question_hinglish)

    def prompt(language):
        return agent_messages(
            "sales", business="X", template=template, language=language, qualification={}, history=[]
        )[0]["content"]

    assert example in prompt("hinglish")
    assert example not in prompt("en")
