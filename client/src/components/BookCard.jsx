import { Link } from "react-router-dom";
import { getAvailableCopies, getGenreName } from "../api/normalizers";
import { useReadingList } from "../context/ReadingListContext";

function initials(title = "Book") {
  return title.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

export default function BookCard({ book }) {
  const available = getAvailableCopies(book);
  const genre = getGenreName(book);
  const title = book.title || "Untitled book";
  const { isInList, addBook, removeBook } = useReadingList();
  const saved = isInList(book.id);

  return (
    <article className="book-card h-100">
      <div className="book-cover" aria-hidden="true">
        {book.coverUrl || book.coverImage ? (
          <img src={book.coverUrl || book.coverImage} alt="" loading="lazy" />
        ) : (
          <span>{initials(title)}</span>
        )}
      </div>
      <div className="book-card-body">
        <span className="genre-pill">{genre}</span>
        <h2 className="book-card-title">{title}</h2>
        <p className="book-author">by {book.author || "Unknown author"}</p>
        <button
          type="button"
          className={`btn btn-sm reading-list-btn ${saved ? "btn-outline-dark-green saved" : "btn-dark-green"}`}
          onClick={() => (saved ? removeBook(book.id) : addBook(book))}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${title} from reading list` : `Add ${title} to reading list`}
        >
          {saved ? "✓ In reading list · Remove" : "+ Add to reading list"}
        </button>
        <div className="book-card-bottom">
          <span className={`availability ${available === 0 ? "unavailable" : ""}`}>
            {available === null ? "Availability not listed" : available === 0 ? "Currently unavailable" : `${available} available`}
          </span>
          <Link className="text-link" to={`/books/${book.id}`}>Details <span aria-hidden="true">→</span></Link>
        </div>
      </div>
    </article>
  );
}