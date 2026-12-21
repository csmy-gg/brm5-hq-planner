// Original 24-unit line icons. Each is paired with an accessible text label.
const paths={
 today:'M3 11 12 3l9 8v10h-7v-7h-4v7H3z',
 stock:'m3 7 9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
 staff:'M5 9a4 4 0 1 1 8 0 4 4 0 1 1-8 0ZM2 21v-2q0-4 7-4t7 4v2m1-16a4 4 0 0 1 0 8m1 3q4 0 4 4v1',
 research:'M9 2h6v6H9zM2 16h6v6H2zm14 0h6v6h-6zM5 16v-4h14v4m-7-8v4',
 plan:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-14 5 3 3 6-5',
 history:'M3 5v5h5m-5 0a9 9 0 1 1 1 7m8-10v6l4 2',
 guide:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
 settings:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4h4v4H8zm6 6h4v4h-4zM6 16h4v4H6z',
 menu:'M3 6h18M3 12h18M3 18h18',
 feedback:'M3 4h18v13H9l-6 4zM7 9h10m-10 4h6',
 account:'M8 8a4 4 0 1 1 8 0 4 4 0 1 1-8 0ZM4 21v-2q0-5 8-5t8 5v2',
 cash:'M2 5h20v14H2zM9 12a3 3 0 1 1 6 0 3 3 0 1 1-6 0ZM5 12h.2M19 12h.2',
 materials:'M2 5h20v14H2zM2 12h20m-10 0V5m-5 7v7m10-7v7',
 metals:'M4 13h7l2 6H2zm9 0h7l2 6h-9zM9 5h6l2 6H7z',
 fuel:'M4 3h12v18H4zM2 21h16M7 6h6v5H7zm9 8h2q1 0 1 2v1a1.5 1.5 0 0 0 3 0V9l-3-4',
 equipment:'M2 8h20v13H2zM8 8V4h8v4M2 13h7m6 0h7M9 12h6v3H9z',
 arrow:'M4 12h16m-6-6 6 6-6 6',
 operations:'M2 14h5l4-9 3 14 3-8 2 3h3',
 delivery:'M2 5h12v12H9m-4 0H2zm12 4h4l4 5v3h-2m-4 0h-2M5 18a2 2 0 1 1 4 0 2 2 0 1 1-4 0m11 0a2 2 0 1 1 4 0 2 2 0 1 1-4 0',
 defense:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM8 11l3 3 5-5',
 infirmary:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
 training:'m2 9 10-5 10 5-10 5zm4 2v6q6 5 12 0v-6m4-2v7',
 filters:'M3 6h18l-7 8v5l-4 2v-7z',
 search:'M3 10a7 7 0 1 1 14 0 7 7 0 1 1-14 0ZM15 15l6 6'
};
export const icon=name=>`<svg class="symbol" aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
