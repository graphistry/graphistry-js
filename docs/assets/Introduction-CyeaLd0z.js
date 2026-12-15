import{j as e,M as o}from"./blocks-Ck9XveUM.js";import{useMDXComponents as s}from"./react-BTtKCW6g.js";import{I as n}from"./Introduction.stories-C9V2lllW.js";import"./preload-helper-PPVm8Dsz.js";import"./iframe-BYjhKh3I.js";import"./index-CG3tSkSN.js";function i(t){const r={a:"a",code:"code",h1:"h1",h2:"h2",p:"p",...s(),...t.components};return e.jsxs(e.Fragment,{children:[e.jsx(o,{title:"Introduction",component:n}),`
`,e.jsx("style",{children:`
  .subheading {
    --mediumdark: '#999999';
    font-weight: 900;
    font-size: 13px;
    color: #999;
    letter-spacing: 6px;
    line-height: 24px;
    text-transform: uppercase;
    margin-bottom: 12px;
    margin-top: 40px;
  }

  .link-list {
    display: grid;
    grid-template-columns: 1fr;
    grid-template-rows: 1fr 1fr;
    row-gap: 10px;
  }

  @media (min-width: 620px) {
    .link-list {
      row-gap: 20px;
      column-gap: 20px;
      grid-template-columns: 1fr 1fr;
    }
  }

  @media all and (-ms-high-contrast:none) {
  .link-list {
      display: -ms-grid;
      -ms-grid-columns: 1fr 1fr;
      -ms-grid-rows: 1fr 1fr;
    }
  }

  .link-item {
    display: block;
    padding: 20px 30px 20px 15px;
    border: 1px solid #00000010;
    border-radius: 5px;
    transition: background 150ms ease-out, border 150ms ease-out, transform 150ms ease-out;
    color: #333333;
    display: flex;
    align-items: flex-start;
  }

  .link-item:hover {
    border-color: #1EA7FD50;
    transform: translate3d(0, -3px, 0);
    box-shadow: rgba(0, 0, 0, 0.08) 0 3px 10px 0;
  }

  .link-item:active {
    border-color: #1EA7FD;
    transform: translate3d(0, 0, 0);
  }

  .link-item strong {
    font-weight: 700;
    display: block;
    margin-bottom: 2px;
  }
  
  .link-item img {
    height: 40px;
    width: 40px;
    margin-right: 15px;
    flex: none;
  }

  .link-item span {
    font-size: 14px;
    line-height: 20px;
  }

  .tip {
    display: inline-block;
    border-radius: 1em;
    font-size: 11px;
    line-height: 12px;
    font-weight: 700;
    background: #E7FDD8;
    color: #66BF3C;
    padding: 4px 12px;
    margin-right: 10px;
    vertical-align: top;
  }

  .tip-wrapper {
    font-size: 13px;
    line-height: 20px;
    margin-top: 40px;
    margin-bottom: 40px;
  }

  .tip-wrapper code {
    font-size: 12px;
    display: inline-block;
  }

  
  `}),`
`,e.jsx(r.h1,{id:"welcome-to-graphistrys-javascript-clients",children:"Welcome to Graphistry's JavaScript clients"}),`
`,e.jsxs(r.p,{children:[`Browse example stories by navigating the left sidebar.
Each example's source code is visible from its `,e.jsx(r.code,{children:"story"})," tab."]}),`
`,e.jsxs(r.p,{children:["Try modifying different properties of a configuration using the ",e.jsx(r.code,{children:"Controls"}),` panel.
In addition, open your browser's developer panel to watch the network traffic and debug messages as you interact.`]}),`
`,e.jsx(r.h2,{id:"graphistry-react-api-docs",children:"Graphistry React API Docs"}),`
`,e.jsx(r.p,{children:"Explore the React stories on the left"}),`
`,e.jsxs(r.p,{children:["See also the ",e.jsx(r.a,{href:"https://github.com/graphistry/graphistry-js/blob/master/projects/client-api-react/src/stories/Graphistry.stories.jsx",rel:"nofollow",children:"React stories source code"})]}),`
`,e.jsx(r.h2,{id:"graphistry-browser-javascript-api-docs",children:"Graphistry Browser JavaScript API Docs"}),`
`,e.jsx(r.p,{children:"Explore the vanilla JS stories on the left"}),`
`,e.jsxs(r.p,{children:["See also the ",e.jsx(r.a,{href:"jsdocs",children:"browser JavaScript API reference"}),", ",e.jsx(r.a,{href:"https://rxjs.dev",rel:"nofollow",children:"main RxJS docs"}),", and ",e.jsx(r.a,{href:"https://github.com/graphistry/graphistry-js/blob/master/projects/client-api-react/src/stories/GraphistryJS.stories.jsx",rel:"nofollow",children:"JS stories source code"})]}),`
`,e.jsx(r.h2,{id:"graphistry-nodejs-javascript-api-docs",children:"Graphistry Node.js JavaScript API Docs"}),`
`,e.jsxs(r.p,{children:["Explore the ",e.jsx(r.a,{href:"node-tsdocs",children:"Node.js API reference and examples"})]}),`
`,e.jsx(r.h2,{id:"multiple-distributions",children:"Multiple distributions"}),`
`,e.jsx(r.p,{children:"The browser libraries are packaged in multiple formats to match different module formats."}),`
`,e.jsx(r.p,{children:"Check the documentation for more information in each client, and contact the Graphistry team for assistance on yours."})]})}function m(t={}){const{wrapper:r}={...s(),...t.components};return r?e.jsx(r,{...t,children:e.jsx(i,{...t})}):i(t)}export{m as default};
