import { useState, useEffect } from 'react';
import { Search } from 'lucide-react';

/**
 * Controlled search input. When `onSubmit` is provided it fires on Enter or button click;
 * when `onChange` is provided it fires as the user types (debounced by the parent).
 */
export default function SearchBar({ value = '', onSubmit, placeholder = 'Search tools, books, instruments…', size = 'md' }) {
  const [text, setText] = useState(value);

  useEffect(() => setText(value), [value]);

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit?.(text.trim());
  };

  const height = size === 'lg' ? 'py-4 text-base' : 'py-2.5 text-sm';

  return (
    <form onSubmit={handleSubmit} role="search" className="relative w-full">
      <label htmlFor="resource-search" className="sr-only">Search resources</label>
      <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      <input
        id="resource-search"
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        maxLength={100}
        className={`input rounded-2xl pl-11 pr-28 shadow-sm ${height}`}
      />
      <button type="submit" className="btn-primary absolute right-1.5 top-1/2 -translate-y-1/2 !py-2">
        Search
      </button>
    </form>
  );
}
