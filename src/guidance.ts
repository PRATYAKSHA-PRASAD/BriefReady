import type { Item } from "./engine";
type Suggestion = { names: string[]; rows: string[][]; check: string };
export function suggestion(item: Item): Suggestion | undefined {
  switch (item.category) {
    case "measurementInput":
      return {
        names: ["Manual entry", "Guided capture"],
        rows: [
          ["Enter measurements and units", "Follow capture instructions"],
          ["Numeric values", "Capture inputs and derived measurements"],
          ["Unit conversion", "Capture capability and permissions"],
        ],
        check:
          "What should happen if a measurement is missing or the shopper declines permission?",
      };
    case "chartSource":
      return {
        names: ["Maintain charts manually", "Sync brand data"],
        rows: [
          ["Select a maintained chart", "Look up the product"],
          ["Versioned chart rows", "Brand identifiers and cached sizes"],
          ["Named chart owner", "Brand data access"],
        ],
        check:
          "A chart changes after a recommendation. How should a returning shopper be informed?",
      };
    case "fitRule":
      return {
        names: ["Recommend one", "Show both sizes"],
        rows: [
          ["Read one recommendation", "Compare the two fits"],
          ["Priority rule", "Per-measurement results"],
          ["Brand guidance", "Detailed size ranges"],
        ],
        check:
          "Try measurements at a boundary and on opposite sides of two size ranges.",
      };
    case "giftMethod":
      return {
        names: ["Reserve a gift", "Fund a gift"],
        rows: [
          ["Claim an available item", "Choose an amount and pay"],
          [
            "Reservation and guest reference",
            "Contributions and remaining balance",
          ],
          ["Shared availability record", "Payment processing and refunds"],
        ],
        check:
          "Two guests select the last gift at the same time. What should each see, and can the total exceed the price?",
      };
    case "registryAccess":
      return {
        names: ["Shared link", "Individual invitations"],
        rows: [
          ["Open the same link", "Open a personal invitation"],
          ["Wishlist link", "Guest invitations and access status"],
          ["Link distribution", "Invitation delivery and validation"],
        ],
        check:
          "If someone forwards an invitation, should the recipient be able to see the list?",
      };
    case "registryEntry":
      return {
        names: ["Enter items", "Import a list"],
        rows: [
          ["Enter each gift directly", "Choose a list to import"],
          ["Individual gift records", "Parsed items and import errors"],
          ["Form validation", "Import format and parser"],
        ],
        check: "What should happen when an item has no price or appears twice?",
      };
    case "bookingFlow":
      return {
        names: ["Collect requests", "Issue tickets"],
        rows: [
          ["Send a group enquiry", "Select a fare and confirm"],
          [
            "Trip details and contact",
            "Passenger records and booking references",
          ],
          ["Organiser follows up", "Airline booking provider"],
        ],
        check:
          "If the fare changes during confirmation, what must the traveller see before committing?",
      };
    case "group":
      return {
        names: ["Invite a group", "Match individuals"],
        rows: [
          ["Share an invitation", "Enter preferences and join a match"],
          ["Invite list", "Preferences and group assignments"],
          ["Group organiser", "Matching rules and availability"],
        ],
        check: "What if a group loses a member just before confirmation?",
      };
    case "transfer":
      return {
        names: ["Shared ride", "Individual rides"],
        rows: [
          ["Join a pickup group", "Select a personal pickup"],
          ["Seat count and shared route", "Individual trip details"],
          ["Vehicle capacity and timing", "Ride availability"],
        ],
        check: "How should a late arrival affect other passengers?",
      };
    case "identity":
      return /vote/i.test(item.question)
        ? {
            names: ["Per browser", "Per ticket"],
            rows: [
              ["Choose an act", "Enter a code and choose an act"],
              ["Browser flag", "Shared used-code record"],
              ["None", "Valid ticket list"],
            ],
            check:
              "Try two tickets on one device, then try the same ticket twice. Which submissions should count?",
          }
        : {
            names: ["Per device", "Per account"],
            rows: [
              ["Continue on this device", "Sign in"],
              ["Local marker", "Account activity"],
              ["Browser storage", "Account provider"],
            ],
            check:
              "Try the same person on a second device. What should happen?",
          };
    case "payment":
      return {
        names: ["Payment link", "Integrated checkout"],
        rows: [
          ["Follow a link", "Complete checkout on site"],
          ["No local order history", "Order status"],
          ["Hosted payment link", "Payment provider API"],
        ],
        check: "What should customers see after a failed or cancelled payment?",
      };
    case "owner":
      return {
        names: ["Client supplies content", "Builder prepares content"],
        rows: [
          ["Send assets", "Approve drafts"],
          ["Source files", "Drafts and approved files"],
          ["Client handoff", "Content approval"],
        ],
        check: "What happens if the content arrives after the agreed date?",
      };
    case "style":
      return {
        names: ["Existing design system", "Custom layout"],
        rows: [
          ["Choose a template", "Review mockups"],
          ["Theme settings", "Design files"],
          ["Brand guide", "Design approval"],
        ],
        check: "Which specific pages and screen sizes need sign-off?",
      };
    case "date":
      return {
        names: ["Preview deadline", "Public launch"],
        rows: [
          ["Review a preview", "Use the published site"],
          ["Sample content", "Approved content"],
          ["Reviewer access", "Hosting and domain access"],
        ],
        check: "Which version must be accessible, to whom and by what date?",
      };
    case "optional":
      return {
        names: ["Current release", "Future release"],
        rows: [
          ["Use the feature now", "Defer the feature"],
          ["Define required data", "No data yet"],
          ["Confirm dependencies", "None in this release"],
        ],
        check:
          "Can the client accept this release without the optional feature?",
      };
    case "destination":
      return {
        names: ["Send by email", "Store submissions"],
        rows: [
          ["Read email", "Open an inbox"],
          ["Email copy", "Submission records"],
          ["Email delivery", "Access control"],
        ],
        check: "Who receives the message, and how will delivery be verified?",
      };
  }
}
export function uncovered(text: string, items: Item[]) {
  const spans = items
    .filter((i) => i.start >= 0 && i.quote)
    .map((i) => [i.start, i.start + i.quote.length])
    .sort((a, b) => a[0] - b[0]);
  let cursor = 0;
  const gaps: { start: number; quote: string }[] = [];
  function gap(end: number) {
    const fragment = text.slice(cursor, end);
    const value = fragment.replace(/^[\s.!?,;:•-]+|[\s.!?,;:•-]+$/gu, "");
    if (
      value.length >= 3 &&
      !/^(?:we need it|it should be|get it live|launch|we need|and|but|we want it|deliver|it must be)$/i.test(
        value,
      )
    ) {
      gaps.push({ start: cursor + fragment.indexOf(value), quote: value });
    }
  }
  for (const [a, b] of spans) {
    if (a > cursor) gap(a);
    cursor = Math.max(cursor, b);
  }
  gap(text.length);
  return gaps;
}
