import { useEffect, useMemo, useState } from "react";
import { getBooks } from "../api/books";
import { getErrorMessage } from "../api/api";
import BookCard from "./BookCard";
import { getGenreName } from "../api/normalizers";

function BookSkeleton() {
  return (
    <div className="book-card skeleton-card" aria-hidden="true">
      <div className="skeleton-cover shimmer" />
      <div className="book-card-body">
        <div className="skeleton-line short shimmer" />
        <div className="skeleton-line shimmer" />
        <div className="skeleton-line medium shimmer" />
      </div>
    </div>
  );
}

export default function BookGrid({ search, genreId, sortBy = "title", onClearFilters }) {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadBooks() {
      setLoading(true);
      setError("");
      try {
        const result = await getBooks({
          search,
          genreId,
          page: 1,
          limit: 100,
          signal: controller.signal,
        });
        setBooks(result);
      } catch (requestError) {
        if (requestError.code !== "ERR_CANCELED" && requestError.name !== "CanceledError") {
          setError(getErrorMessage(requestError));
          setBooks([]);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadBooks();
    return () => controller.abort();
  }, [search, genreId]);

  const sortedBooks = useMemo(() => {
    const copy = [...books];
    if (sortBy === "author") {
      return copy.sort((a, b) => (a.author || "").localeCompare(b.author || ""));
    }
    if (sortBy === "title") {
      return copy.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
    }
    return copy;
  }, [books, sortBy]);

  if (loading) {
    return (
      <section aria-label="Loading books">
        <div className="results-heading"><span className="eyebrow">THE COLLECTION</span><span className="text-muted small">Loading catalog…</span></div>
        <div className="book-grid">{Array.from({ length: 6 }, (_, index) => <BookSkeleton key={index} />)}</div>
      </section>
    );
  }

  if (error) {
    return (
      <div className="state-panel error-panel" role="alert">
        <div className="state-icon">!</div>
        <h2>We couldn't load the catalog</h2>
        <p>{error}</p>
        <button className="btn btn-dark-green" onClick={() => window.location.reload()}>Try again</button>
      </div>
    );
  }

  if (sortedBooks.length === 0) {
    return (
      <div className="state-panel">
        <div className="state-icon">⌕</div>
        <h2>No books found</h2>
        <p>Try a different search term or choose another genre.</p>
        <button className="btn btn-outline-dark-green" onClick={onClearFilters}>Clear filters</button>
      </div>
    );
  }

  return (
    <section aria-label="Book results">
      <div className="results-heading">
        <span className="eyebrow">THE COLLECTION</span>
        <span className="text-muted small">{sortedBooks.length} {sortedBooks.length === 1 ? "book" : "books"} found</span>
      </div>
      <div className="book-grid">
        {sortedBooks.map((book) => <BookCard key={book.id} book={book} />)}
      </div>
    </section>
  );
}