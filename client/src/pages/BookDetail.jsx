import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getBookById } from "../api/books";
import { getErrorMessage } from "../api/api";
import { getAvailableCopies, getGenreName } from "../api/normalizers";

function DetailRow({ label, value }) {
  return (
    <div className="detail-row">
      <dt>{label}</dt>
      <dd>{value === null || value === undefined || value === "" ? "Not provided" : String(value)}</dd>
    </div>
  );
}

export default function BookDetail() {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadBook() {
      setLoading(true);
      setError("");
      setBook(null);
      try {
        const result = await getBookById(id, { signal: controller.signal });
        if (!result || typeof result !== "object" || result.id === undefined) {
          throw new Error("The API response did not contain a valid book record.");
        }
        setBook(result);
      } catch (requestError) {
        if (requestError.code !== "ERR_CANCELED" && requestError.name !== "CanceledError") {
          setError(getErrorMessage(requestError));
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadBook();
    return () => controller.abort();
  }, [id]);

  if (loading) {
    return <main className="container page-wrap"><div className="detail-loading shimmer" /><p className="text-muted mt-3">Loading book details…</p></main>;
  }

  if (error) {
    return (
      <main className="container page-wrap">
        <Link to="/" className="back-link">← Back to catalog</Link>
        <div className="state-panel error-panel mt-4" role="alert">
          <div className="state-icon">!</div><h2>Couldn't load this book</h2><p>{error}</p>
        </div>
      </main>
    );
  }

  const available = getAvailableCopies(book);
  const totalCopies = book.totalCopies ?? book.copies ?? "Not provided";

  return (
    <main className="container page-wrap">
      <Link to="/" className="back-link">← Back to catalog</Link>
      <div className="detail-layout">
        <div className="detail-cover">
          {book.coverUrl || book.coverImage ? (
            <img src={book.coverUrl || book.coverImage} alt={`Cover of ${book.title}`} />
          ) : (
            <span aria-hidden="true">{(book.title || "B").trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase()}</span>
          )}
        </div>
        <section className="detail-content">
          <p className="eyebrow">BOOK DETAILS</p>
          <span className="genre-pill">{getGenreName(book)}</span>
          <h1>{book.title || "Untitled book"}</h1>
          <p className="detail-author">by {book.author || "Unknown author"}</p>
          <p className={`detail-availability ${available === 0 ? "unavailable" : ""}`}>
            {available === null ? "Availability not listed" : available === 0 ? "Currently unavailable" : `${available} copies available`}
          </p>
          {book.description && <p className="book-description">{book.description}</p>}

          <div className="detail-info-card">
            <h2>About this book</h2>
            <dl className="detail-list">
              <DetailRow label="ISBN" value={book.isbn} />
              <DetailRow label="Genre" value={getGenreName(book)} />
              <DetailRow label="Author" value={book.author} />
              <DetailRow label="Total copies" value={totalCopies} />
              <DetailRow label="Available copies" value={available} />
              <DetailRow label="Published" value={book.publishedYear ?? book.yearPublished} />
            </dl>
          </div>
        </section>
      </div>
    </main>
  );
}