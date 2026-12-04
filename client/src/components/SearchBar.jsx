import { useEffect, useState } from "react";

export default function SearchBar({ onSearch, delay = 400 }) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => onSearch(query), delay);
    // Cancel the previous timer whenever the user types again or the component unmounts.
    return () => window.clearTimeout(timer);
  }, [query, delay, onSearch]);

  return (
    <div className="search-box">
      <span className="search-symbol" aria-hidden="true">⌕</span>
      <input
        type="search"
        className="form-control search-input"
        placeholder="Search by book title or author..."
        aria-label="Search books by title or author"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {query && (
        <button className="clear-search" type="button" onClick={() => setQuery("")} aria-label="Clear search">
          ×
        </button>
      )}
    </div>
  );
}