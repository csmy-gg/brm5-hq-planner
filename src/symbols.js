// First-party line drawings. Interactive controls keep their existing text labels.
const paths={
 today:'M4 13l8-7 8 7M6 12v8h12v-8M10 20v-6h4v6M9 5V3h6v2',
 stock:'M4 9l8-5 8 5v9l-8 3-8-3zM4 9l8 5 8-5m-8 5v7m-4-14 8 5',
 staff:'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-5 8v-1a5 5 0 0 1 10 0v1zm11-14a3 3 0 1 1 0 6m2 3a4 4 0 0 1 3 4v1',
 research:'M10 4h4v4h-4zM5 16h4v4H5zm10 0h4v4h-4zM12 8v4m-5 4v-4h10v4',
 plan:'M5 5h14v15H5zM5 9h14M9 3v4m6-4v4m-7 7 3 3 5-5',
 history:'M4 10A8 8 0 1 1 6 18M4 5v5h5m3-2v5l3 2',
 guide:'M12 6C9 4 6 4 4 5v14c3-1 6-1 8 1 2-2 5-2 8-1V5c-2-1-5-1-8 1v14m-5-9h2m6 0h2',
 settings:'M4 6h6m4 0h6M4 12h11m4 0h1M4 18h3m4 0h9M10 4v4m4-4v4m1 2v4m4-4v4M7 16v4m4-4v4',
 menu:'M5 6h14M5 12h14M5 18h14',
 feedback:'M4 5h16v12h-9l-5 3v-3H4zm4 5h8m-8 3h5',
 account:'M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm-6 9v-1a6 6 0 0 1 12 0v1z',
 cash:'M4 7h16v10H4zm3 3h2m6 4h2m-5-4v4',
 materials:'M5 5h14v14H5zM5 9h14M9 5v4m6-4v4m-5 4h4m-2 0v6',
 metals:'M12 4l7 7-7 9-7-9zm-7 7h14m-7-7-3 7 3 9',
 fuel:'M12 4c-2 4-6 7-6 11a6 6 0 0 0 12 0c0-4-4-7-6-11zm0 13a2 2 0 0 1-2-2',
 equipment:'M5 8h14v11H5zm4 0V5h6v3m-10 4h14m-9 0v3h4v-3',
 arrow:'M5 12h13m-5-5 5 5-5 5',
 operations:'M4 18h16M6 14l4-4 3 2 5-6m-4 0h4v4',
 delivery:'M4 7h10v10H4zm10 3h3l3 4v3h-6M8 17a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm9 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z',
 defense:'M12 4l7 3v5c0 3-3 6-7 8-4-2-7-5-7-8V7zm-3 8 2 2 4-4',
 infirmary:'M5 7h14v12H5zm4 0V5h6v2m-3 3v6m-3-3h6',
 training:'M3 9l9-4 9 4-9 4zM7 11v5l5 3 5-3v-5m4-2v5',
 filters:'M5 6h14l-5 6v5l-4 2v-7zM8 9h8',
 search:'M10.5 16a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zm4-1 4.5 4.5'
};

export const icon=name=>`<svg class="symbol" aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
