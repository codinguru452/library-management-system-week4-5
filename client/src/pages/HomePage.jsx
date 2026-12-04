import { useCallback, useEffect, useState } from "react";
import SearchBar from "../components/SearchBar";
import GenreFilter from "../components/GenreFilter";
import BookGrid from "../components/BookGrid";
import { getGenres } from "../api/genres";
import { getErrorMessage } from "../api/api";

export default function HomePage() {
  // Shared state lives here because both the controls and BookGrid need it.
  const [search, setSearch] = useState("");
  const [genreId, setGenreId] = useState("");
  const [sortBy, setSortBy] = useState("title");
  const [genres, setGenres] = useState([]);
  const [genresError, setGenresError] = useState("");
  const [genresLoading, setGenresLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function loadGenres() {
      try {
        const result = await getGenres({ signal: controller.signal });
        setGenres(result);
      } catch (error) {
        if (error.code !== "ERR_CANCELED" && error.name !== "CanceledError") {
          setGenresError(getErrorMessage(error));
        }
      } finally {
        if (!controller.signal.aborted) setGenresLoading(false);
      }
    }

    loadGenres();
    return () => controller.abort();
  }, []);

  const handleSearch = useCallback((value) => setSearch(value), []);

  function clearFilters() {
    setSearch("");
    setGenreId("");
  }

  return (
    <main>
      <section className="hero-section">
        <div className="container hero-content">
          <p className="eyebrow hero-eyebrow">A WORLD OF STORIES, ONE CLICK AWAY</p>
          <h1>Find your next<br /><em>great read.</em></h1>
          <p className="hero-description">Explore the collection, discover new authors, and find a book worth getting lost in.</p>
          <div className="hero-note"><span className="hero-dot" /> Your library, ready to explore</div>
        </div>
        <div className="hero-decoration" aria-hidden="true"><span>READ</span><span>DISCOVER</span><span>REPEAT</span></div>
      </section>

      <section className="container catalog-section">
        <div className="catalog-intro">
          <div>
            <p className="eyebrow">BROWSE THE LIBRARY</p>
            <h2>Explore the collection</h2>
            <p className="section-description">Search by title or author, or narrow things down by genre.</p>
          </div>
        </div>

        <div className="catalog-toolbar">
          <div className="search-area">
            <label className="form-label" htmlFor="catalog-search">Search</label>
            <SearchBar onSearch={handleSearch} />
          </div>
          <GenreFilter genres={genres} value={genreId} onChange={setGenreId} loading={genresLoading} />
          <div className="filter-control sort-control">
            <label className="form-label" htmlFor="sort-books">Sort by</label>
            <select id="sort-books" className="form-select" value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="title">Title (A–Z)</option>
              <option value="author">Author (A–Z)</option>
            </select>
          </div>
        </div>

        {genresError && <p className="small text-warning-emphasis mt-2 mb-0">Genre filter unavailable: {genresError}</p>}
        <BookGrid search={search} genreId={genreId} sortBy={sortBy} onClearFilters={clearFilters} />
      </section>
    </main>
  );
}