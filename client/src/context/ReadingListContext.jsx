import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from "react";
import { getAvailableCopies, getGenreName } from "../api/normalizers";

const STORAGE_KEY = "openshelf_reading_list";

const ReadingListContext = createContext(null);

// The reducer decides how the list changes for each action.
// It must not change the old state: it always returns a new array.
export function readingListReducer(state, action) {
  switch (action.type) {
    case "ADD_BOOK": {
      // Prevent duplicates: if the book is already saved, keep the list as it is.
      if (state.some((book) => book.id === action.payload.id)) return state;
      return [...state, action.payload];
    }
    case "REMOVE_BOOK":
      return state.filter((book) => book.id !== action.payload);
    case "CLEAR_LIST":
      return [];
    default:
      return state;
  }
}

// Read the saved list when the app loads. Bad or missing data gives an empty list.
function loadInitialList() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!Array.isArray(saved)) return [];
    const seen = new Set();
    return saved.filter((book) => {
      const valid = book && typeof book === "object" && book.id !== undefined && !seen.has(book.id);
      if (valid) seen.add(book.id);
      return valid;
    });
  } catch {
    return [];
  }
}

// Keep only what the reading list needs, so a saved book still shows even if the API is offline.
function toReadingListItem(book) {
  return {
    id: book.id,
    title: book.title || "Untitled book",
    author: book.author || "Unknown author",
    genre: getGenreName(book),
    availableCopies: getAvailableCopies(book),
    coverUrl: book.coverUrl || book.coverImage || null,
    addedAt: new Date().toISOString(),
  };
}

export function ReadingListProvider({ children }) {
  // The third argument runs once at start-up to restore the saved list.
  const [books, dispatch] = useReducer(readingListReducer, undefined, loadInitialList);

  // Save to localStorage every time the list changes.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
    } catch {
      // Storage may be blocked or full; the list still works until the page is closed.
    }
  }, [books]);

  const addBook = useCallback((book) => dispatch({ type: "ADD_BOOK", payload: toReadingListItem(book) }), []);
  const removeBook = useCallback((bookId) => dispatch({ type: "REMOVE_BOOK", payload: bookId }), []);
  const clearList = useCallback(() => dispatch({ type: "CLEAR_LIST" }), []);

  const value = useMemo(
    () => ({
      books,
      count: books.length,
      addBook,
      removeBook,
      clearList,
      isInList: (bookId) => books.some((book) => book.id === bookId),
    }),
    [books, addBook, removeBook, clearList]
  );

  return <ReadingListContext.Provider value={value}>{children}</ReadingListContext.Provider>;
}

// Convenient hook: const { books, count, addBook, removeBook, clearList, isInList } = useReadingList();
export function useReadingList() {
  const context = useContext(ReadingListContext);
  if (!context) throw new Error("useReadingList must be used inside <ReadingListProvider>");
  return context;
}
