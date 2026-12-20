import React from 'react';

const paths = {
  City: 'M3 21h18M5 21V9h6v12M11 21V3h8v18M7 13h2m-2 4h2m4-10h4m-4 4h4m-4 4h4',
  Camera: 'M4 7h11v10H4zM15 10l5-3v10l-5-3',
  Lighting: 'M9 18h6m-5 3h4M9 15c-1-2-3-3-3-6a6 6 0 1112 0c0 3-2 4-3 6z',
  Sensor: 'M3 12h4l2-6 4 12 2-6h6',
  Search: 'M15 15l5 5m-1-10a7 7 0 11-14 0 7 7 0 0114 0z',
  Plus: 'M12 4v16M4 12h16',
  Pin: 'M12 21s6-6 6-11a6 6 0 10-12 0c0 5 6 11 6 11z M12 10h.01',
  Edit: 'M4 20l4-1 11-11-3-3L5 16zM13 8l3 3',
  Trash: 'M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13m-6 4v5m2-5v5',
  Close: 'M5 5l14 14M19 5L5 19',
};

export default function Icon({ name = 'City', size = 22, ...attributes }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...attributes}><path d={paths[name] ?? paths.City} /></svg>;
}
