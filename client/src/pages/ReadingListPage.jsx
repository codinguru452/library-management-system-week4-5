import { Link } from "react-router-dom";
import { useReadingList } from "../context/ReadingListContext";

function initials(title = "Book") {
  return title.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

export default function ReadingListPage() {
  const { books, count, removeBook, clearList } = useReadingList();

  function handleClear() {
    if (window.confirm("Remove all books from your reading list?")) clearList();
  }

  if (count === 0) {
    return (
      <main className="container page-wrap">
        <div className="state-panel">
          <div className="state-icon" aria-hidden="true">☰</div>
          <h2>Your reading list is empty</h2>
          <p>Browse the catalogue and press “Add to reading list” on any book you want to read next.</p>
          <Link className="btn btn-dark-green" to="/">Browse books</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="container page-wrap">
      <div className="results-heading mb-4">
        <div>
          <p className="eyebrow mb-2">YOUR READING LIST</p>
          <h1 className="form-title mb-0">{count} {count === 1 ? "book" : "books"} saved</h1>
        </div>
        <button type="button" className="btn btn-outline-dark-green" onClick={handleClear}>Clear list</button>
      </div>

      <ul className="reading-list">
        {books.map((book) => (
          <li key={book.id} className="reading-item">
            <div className="reading-cover" aria-hidden="true">
              {book.coverUrl ? <img src={book.coverUrl} alt="" loading="lazy" /> : <span>{initials(book.title)}</span>}
            </div>
            <div className="reading-info">
              <span className="genre-pill">{book.genre}</span>
              <h2 className="reading-title">
                <Link to={`/books/${book.id}`}>{book.title}</Link>
              </h2>
              <p className="book-author mb-0">by {book.author}</p>
            </div>
            <button
              type="button"
              className="btn btn-outline-dark-green btn-sm"
              onClick={() => removeBook(book.id)}
              aria-label={`Remove ${book.title} from reading list`}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
