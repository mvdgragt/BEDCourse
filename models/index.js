// All relationships in one place. Import the models from this file,
// so the relationships always exist before you use them.
import Author from "./Author.js";
import Book from "./Book.js";
import Loan from "./Loan.js";
import Member from "./Member.js";

// One-to-many: one author has many books.
Author.hasMany(Book, { foreignKey: "author_id" });
Book.belongsTo(Author, { foreignKey: "author_id" });

// Many-to-many: members and books, through loans.
// unique: false, because a member can borrow the same book again later.
Member.belongsToMany(Book, {
  through: { model: Loan, unique: false },
  foreignKey: "member_id",
  otherKey: "book_id",
});
Book.belongsToMany(Member, {
  through: { model: Loan, unique: false },
  foreignKey: "book_id",
  otherKey: "member_id",
});

// Loans can also be used directly. We need this because belongsToMany shows each
// book only once, even if the member borrowed it twice. See QUERIES.md.
Member.hasMany(Loan, { foreignKey: "member_id" });
Loan.belongsTo(Member, { foreignKey: "member_id" });
Book.hasMany(Loan, { foreignKey: "book_id" });
Loan.belongsTo(Book, { foreignKey: "book_id" });

export { Author, Book, Loan, Member };
