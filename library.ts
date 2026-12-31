import { z } from "zod";

const catalogue = {
  dune: { title: "dune", copiesAvailable: 3 },
  neuromancer: { title: "neuromancer", copiesAvailable: 1 },
  foundation: { title: "foundation", copiesAvailable: 0 },
};

// Schemas
export const BookTitleSchema = z.enum(["dune", "neuromancer", "foundation"]);

export const BookSchema = z.object({
  title: BookTitleSchema,
  copiesAvailable: z.number().int().nonnegative(),
});

export const LoanSchema = z.object({
  loanId: z.number().int().positive(),
  title: BookTitleSchema,
  memberId: z.number().int().positive(),
});

export const MembershipSchema = z.enum(["basic", "premium"]);

export const MemberSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  membership: MembershipSchema,
  booksOnLoan: z.number().int().nonnegative(),
});

export const BookTitlesSchema = z.array(BookTitleSchema).min(1).max(3);

// Types inferred from the schemas
export type Book = z.infer<typeof BookSchema>;
export type Loan = z.infer<typeof LoanSchema>;
export type Membership = z.infer<typeof MembershipSchema>;

export const findBook = (title: unknown): Book => {
  const bookTitle = BookTitleSchema.parse(title);
  return BookSchema.parse(catalogue[bookTitle]);
};

export const checkOutBook = (book: unknown): number => {
  const validBook = BookSchema.parse(book);
  if (validBook.copiesAvailable === 0) {
    throw new Error("No copies available");
  }
  return Math.floor(Math.random() * 9000) + 1000;
};

export const registerLoan = (
  loanId: unknown,
  title: unknown,
  memberId: unknown,
): Loan => {
  return LoanSchema.parse({ loanId, title, memberId });
};

export const borrowBook = (title: unknown, memberId: unknown): Loan => {
  const book = findBook(title);
  const loanId = checkOutBook(book);
  return registerLoan(loanId, book.title, memberId);
};

export const borrowLimit = (membership: Membership): number => {
  return membership === "premium" ? 5 : 2;
};

export const canBorrow = (member: unknown): boolean => {
  const { membership, booksOnLoan } = MemberSchema.parse(member);
  return booksOnLoan < borrowLimit(membership);
};

export const borrowWithLimit = (title: unknown, member: unknown): Loan => {
  const validMember = MemberSchema.parse(member);
  if (!canBorrow(validMember)) {
    throw new Error("Borrowing limit reached");
  }
  return borrowBook(title, validMember.id);
};

export const borrowBooks = (titles: unknown, member: unknown): Loan[] => {
  const validTitles = BookTitlesSchema.parse(titles);
  const { id, membership, booksOnLoan } = MemberSchema.parse(member);
  if (booksOnLoan + validTitles.length > borrowLimit(membership)) {
    throw new Error("Borrowing limit reached");
  }
  return validTitles.map((title) => borrowBook(title, id));
};

const copies: number = "three";
