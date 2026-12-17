import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api-client";
import { ApiErrorNotice, Badge, Button, Card, CardBody, CardHeader, PageHeader, Skeleton } from ".";

describe("Button", () => {
  it("is a button that passes clicks and attributes through", () => {
    const onClick = vi.fn();
    render(
      <Button variant="primary" size="sm" onClick={onClick} type="submit">
        Save
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveAttribute("type", "submit");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("does not fire when disabled", () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Save
      </Button>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("Badge", () => {
  it("shows its text and keeps the tone out of the DOM", () => {
    render(<Badge tone="good">Booked</Badge>);
    const badge = screen.getByText("Booked");
    expect(badge.tagName).toBe("SPAN");
    expect(badge).not.toHaveAttribute("tone");
  });
});

describe("Card", () => {
  it("shows a header with its title, description and action", () => {
    render(
      <Card aria-label="Leads">
        <CardHeader title="New leads" description="This week" action={<button>See all</button>} />
        <CardBody>12</CardBody>
      </Card>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "New leads" })).toBeInTheDocument();
    expect(screen.getByText("This week")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "See all" })).toBeInTheDocument();
    expect(screen.getByLabelText("Leads")).toHaveTextContent("12");
  });
});

describe("PageHeader", () => {
  it("shows the page title and its actions", () => {
    render(<PageHeader title="Leads" description="Everyone who wrote in" actions={<button>Add lead</button>} />);
    expect(screen.getByRole("heading", { level: 1, name: "Leads" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add lead" })).toBeInTheDocument();
  });
});

describe("Skeleton", () => {
  it("is hidden from screen readers", () => {
    const { container } = render(<Skeleton />);
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
  });
});

describe("ApiErrorNotice", () => {
  it("renders the message as an alert, with a hint for a developer", () => {
    render(<ApiErrorNotice error={new ApiError(0, "Can't reach the Staffly API")} what="leads" />);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Couldn't load leads");
    expect(alert).toHaveTextContent("Can't reach the Staffly API");
    expect(alert).toHaveTextContent("uvicorn");
  });
});
