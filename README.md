# tinytools

https://tt.crda.dev

a collection of simple client-side web tools. calculate percentages, count words, split/merge pdfs, convert json, build utm tags, request new tools, and check urls directly in your browser with no server uploads.

## features

- **100% client-side processing**: your data never leaves your browser, ensuring absolute privacy and security.
- **percentage calculator**: instantly calculate percentages, differences, increases, and fractions as you type.
- **pdf split & join**: extract specific pages or merge multiple pdf documents locally using `pdf-lib`.
- **pdf compress & convert**: reduce pdf file size locally in your browser, or convert pdfs to word, powerpoint, excel and png images via cloudconvert api.
- **character counter & text analyzer**: analyze text length, word count, sentence count, and readability in real-time.
- **url http status checker**: check http status codes, redirect destinations, and response headers for multiple urls in bulk.
- **url redirect checker**: track the complete path a url takes, identifying redirect chains, intermediate urls, status codes, and headers.
- **json to csv converter**: convert json objects or arrays recursively (with nested attribute auto-flattening) to csv. features a 10-row preview and excelsior-compatible downloads.
- **utm build & verify**: build campaigns with structured url inputs or inspect existing urls to analyze parameters. categorizes traffic directly under google analytics 4 (ga4) default channel grouping rules.
- **background image remover**: remove backgrounds from photos and product images 100% locally in your browser using local webassembly vision models.
- **qr code generator**: create custom qr codes for urls, text, and wi-fi networks with instant png and svg downloads — 100% local and never expires.
- **image compressor & converter**: compress, resize, and convert images to webp, jpeg, or png in bulk locally in your browser using html5 canvas.
- **top navigation & single-column layout**: clean sticky top header with quick tool request links, github repository shortcut, and theme toggle.
- **search & empty state feedback**: instant filtering with clear no-results feedback and direct request links.
- **favorites & pinned tools**: star your favorite tools to pin them to the top of your dashboard or filter them instantly using the `[★ FAVS]` tag button, with automatic session persistence.

## design system

built with a focus on modern web aesthetics, featuring:
- sleek glassmorphism ui cards
- clean single-column desktop layout & responsive grid
- dark/light mode preference memory & system color scheme auto-detection
- vanilla html, css, and es6 javascript (no heavy frameworks required)

## dependencies

this project uses the following dependencies:
- **pdf-lib**: dynamically loaded via cdn for client-side pdf modification (splitting, joining, and reconstruction)
- **pdf.js**: dynamically loaded via cdn for client-side pdf rendering and compression
- **imgly background removal**: dynamically loaded via cdn for 100% client-side webassembly/onnx background removal
- **qrcode**: dynamically loaded via cdn for 100% client-side qr code generation (png & svg)
- **cloudconvert api**: integration used by serverless functions to convert pdf files to docx, pptx, xlsx, and png
- **vercel serverless functions**: serverless backend endpoints used for checking url statuses and interacting with the cloudconvert api
- **smtp2go**: api integration used by our serverless function to securely relay new tool suggestions to the maintainer's mailbox.

## getting started

because the tools are entirely static and client-side, you can run them locally with zero configuration.

to run locally for development:
```bash
npx vercel dev
```
then visit `http://localhost:3000` in your browser.

### qa & testing stack

we use vitest for unit testing and eslint + prettier for linting and formatting.

to run tests locally:
```bash
npm run test
```

to run linting checks:
```bash
npm run lint
```

## structure tree

```
tinytools/
├── index.html            # main html entry point
├── vercel.json           # vercel configuration
├── eslint.config.js      # eslint rules configuration
├── .prettierrc           # prettier config rules
├── package.json          # dependencies and npm scripts
├── assets/               # static images and icons
│   ├── logo.png          # application logo
│   └── tinytools.png    # project branding image
├── css/                  # styling files
│   ├── main.css          # global styling
│   └── tools/            # tool-specific stylesheets
│       ├── percentage.css       # percentage calculator styles
│       ├── pdf.css              # pdf split & join styles
│       ├── text.css             # character counter styles
│       ├── pdftools.css         # pdf compress & convert styles
│       ├── bulk-status.css      # url http status checker styles
│       ├── redirect-checker.css # url redirect checker styles
│       ├── json-to-csv.css      # json to csv converter styles
│       ├── csp-tool.css         # csp build & verify styles
│       ├── bg-remover.css       # background image remover styles
│       ├── qr-generator.css     # qr code generator styles
│       └── image-compressor.css # image compressor & converter styles
├── js/                   # javascript files
│   ├── app.js            # main routing and search logic
│   ├── shared/
│   │   ├── favorites.js  # shared favorites persistence & sorting helpers
│   │   ├── theme.js      # shared theme auto-detection & preference helpers
│   │   └── utils.js      # shared helper functions
│   └── tools/            # tool-specific script files
│       ├── percentage.js        # percentage calculator logic
│       ├── pdf.js               # pdf split & join logic
│       ├── text.js              # character counter logic
│       ├── pdftools.js          # pdf compress & convert logic
│       ├── bulk-status.js       # url http status checker logic
│       ├── redirect-checker.js  # url redirect checker logic
│       ├── json-to-csv.js       # json to csv converter logic
│       ├── utm-builder.js       # utm campaign builder logic
│       ├── bg-remover.js        # background image remover logic
│       ├── qr-generator.js      # qr code generator logic
│       ├── image-compressor.js  # image compressor & converter logic
│       └── __tests__/           # vitest unit tests
│           ├── favorites.test.js
│           ├── percentage.test.js
│           ├── text.test.js
│           ├── theme.test.js
│           ├── bulk-status.test.js
│           ├── redirect-checker.test.js
│           ├── json-to-csv.test.js
│           ├── utm-builder.test.js
│           ├── bg-remover.test.js
│           ├── qr-generator.test.js
│           └── image-compressor.test.js
└── api/                  # vercel serverless functions
    ├── cc-start.js       # start cloudconvert job
    ├── cc-status.js      # check cloudconvert status
    └── check-url.js      # proxy to fetch headers and redirects
```

## deployment

this project is built to be hosted on any static hosting provider. it is currently configured for continuous deployment via vercel. simply push to the main branch, and the live site updates automatically.
