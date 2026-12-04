export default function GenreFilter({ genres, value, onChange, loading = false }) {
  return (
    <div className="filter-control">
      <label className="form-label" htmlFor="genre-filter">Genre</label>
      <select
        id="genre-filter"
        className="form-select"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={loading}
      >
        <option value="">All genres</option>
        {genres.map((genre) => (
          <option key={genre.id} value={genre.id}>
            {genre.name || genre.title || `Genre ${genre.id}`}
          </option>
        ))}
      </select>
    </div>
  );
}