import { slugify } from "./schema";
import type { Post, Tag } from "./types";

function post(
  tag: Tag,
  eventDate: string,
  title: string,
  label: string,
  summary = "",
  tech: string[] = [],
): Post {
  const slug = slugify(title);
  return {
    id: slug,
    slug,
    title,
    tags: [tag],
    summary,
    label,
    body: "",
    tech,
    image: null,
    eventDate,
    status: "published",
  };
}

const TECH = ["[TECH]", "[TECH]", "[TECH]"];
const RESULT = "[The result, in one line.]";
const TRIP = "[One line about the trip]";

// Only the year of a book is known: month and day just keep the design's order.
// Bracketed placeholders have no date at all, so they use 1970 the same way.
export const samplePosts: Post[] = [
  post("book", "2026-01-01", "Show Your Work!", "Austin Kleon"),
  post("book", "2025-01-02", "Shoe Dog", "Phil Knight"),
  post("book", "2025-01-01", "The 10X Rule", "Grant Cardone"),
  post("book", "2024-01-02", "Steal Like an Artist", "Austin Kleon"),
  post("book", "2024-01-01", "Tuesdays with Morrie", "Mitch Albom"),
  post("book", "2023-01-03", "The Psychology of Money", "Morgan Housel"),
  post("book", "2023-01-02", "The Defining Decade", "Meg Jay"),
  post("book", "2023-01-01", "The Subtle Art of Not Giving a F*ck", "Mark Manson"),
  post("book", "2022-01-02", "How to Win Friends and Influence People", "Dale Carnegie"),
  post("book", "2022-01-01", "The Alchemist", "Paulo Coelho", "My first book, a gift from my teacher."),

  post("adventure", "1970-01-04", "[PLACE 4]", "[MONTH YEAR]", TRIP),
  post("adventure", "1970-01-03", "[PLACE 3]", "[MONTH YEAR]", TRIP),
  post("adventure", "1970-01-02", "[PLACE 2]", "[MONTH YEAR]", TRIP),
  post("adventure", "1970-01-01", "[PLACE 1]", "[MONTH YEAR]", TRIP),

  // Home's learning line, then the Portfolio page's course cards.
  post("learning", "1970-01-10", "[POST TAGGED LEARNING 2]", "BLOG POST · [DATE]", "Added from the blog"),
  post("learning", "1970-01-09", "[POST TAGGED LEARNING 1]", "BLOG POST · [DATE]", "Added from the blog"),
  post("learning", "1970-01-08", "[TOPIC YOU TAUGHT YOURSELF]", "SELF-TAUGHT · [YEAR]", "[Where you learned it]"),
  post("learning", "1970-01-07", "[MSC COURSE, UNIVERSITY]", "MSC · [YEARS]", "[What you went deep on]"),
  post("learning", "1970-01-06", "[ROLE, COMPANY]", "INTERNSHIP · [YEAR]", "[What real work taught you]"),
  post("learning", "1970-01-05", "[DEGREE, COLLEGE]", "COLLEGE · [YEARS]", "[The biggest thing you learned]"),
  post("learning", "1970-01-04", "[COURSE OR SKILL 1]", "[WHERE, YEAR]"),
  post("learning", "1970-01-03", "[COURSE OR SKILL 2]", "[WHERE, YEAR]"),
  post("learning", "1970-01-02", "[COURSE OR SKILL 3]", "[WHERE, YEAR]"),
  post("learning", "1970-01-01", "[COURSE OR SKILL 4]", "[WHERE, YEAR]"),

  post("work", "1970-01-03", "[WORK PROJECT 1]", "[COMPANY] · [YEAR]", RESULT, TECH),
  post("work", "1970-01-02", "[WORK PROJECT 2]", "[COMPANY] · [YEAR]", RESULT, TECH),
  post("work", "1970-01-01", "[WORK PROJECT 3]", "[COMPANY] · [YEAR]", RESULT, TECH),

  post("personal", "1970-01-03", "[PERSONAL PROJECT 1]", "[YEAR]", RESULT, TECH),
  post("personal", "1970-01-02", "[PERSONAL PROJECT 2]", "[YEAR]", RESULT, TECH),
  post("personal", "1970-01-01", "[PERSONAL PROJECT 3]", "[YEAR]", RESULT, TECH),

  post("achievement", "1970-01-04", "[ACHIEVEMENT 1]", "[YEAR]"),
  post("achievement", "1970-01-03", "[ACHIEVEMENT 2]", "[YEAR]"),
  post("achievement", "1970-01-02", "[ACHIEVEMENT 3]", "[YEAR]"),
  post("achievement", "1970-01-01", "[ACHIEVEMENT 4]", "[YEAR]"),
];
