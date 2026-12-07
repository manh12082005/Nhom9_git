const paths = {
  overview: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5.5 9.5v10h13v-10M9.5 19.5v-6h5v6" /></>,
  categories: <><path d="M12 3.5c1.9 2.2 3 4.1 3 6a3 3 0 1 1-6 0c0-1.9 1.1-3.8 3-6Z" /><path d="M6.5 13.5c-1.6 1.1-2.5 2.4-2.5 3.8a3.2 3.2 0 0 0 6.4 0M17.5 13.5c1.6 1.1 2.5 2.4 2.5 3.8a3.2 3.2 0 0 1-6.4 0M12 12v8" /></>,
  products: <><path d="M4 7.5 12 3l8 4.5-8 4.5-8-4.5Z" /><path d="M4 7.5v9l8 4.5 8-4.5v-9M12 12v9" /></>,
  customers: <><circle cx="9" cy="8" r="3.2" /><path d="M3.5 20c.3-3.1 2.2-5 5.5-5s5.2 1.9 5.5 5M16 5.4a3.1 3.1 0 0 1 0 5.9M17 15c2.2.6 3.4 2.2 3.6 5" /></>,
  orders: <><path d="M6 3.5h8l4 4v13H6z" /><path d="M14 3.5v4h4M9 12h6M9 16h6" /></>,
  logout: <><path d="M10 4H5v16h5M14 8l4 4-4 4M8 12h10" /></>,
  menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  search: <><circle cx="10.8" cy="10.8" r="6.3" /><path d="m16 16 4.5 4.5" /></>,
}

export default function AdminIcon({ name, size = 18 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {paths[name] || paths.overview}
    </svg>
  )
}
