# Implementation Plan - PDF/DOCX and Image Plain Text MCQ Generation (Revision 1)

This revision proposes integrating the PDF/DOCX text extraction server directly into the **Vite dev server** as a middleware. This eliminates the need for users to run a separate backend process on port `3001` and avoids any CORS/connection issues. We also add true Drag & Drop support to the UI.

---

## User Review Required

> [!IMPORTANT]
> - The backend Express server will be deprecated. Instead, the Vite server will serve the `/api/extract` endpoint using custom Connect middleware configured in `vite.config.js`.
> - This means you only need to run the frontend server (`npm run dev`) for PDF/DOCX uploading to work!
> - The frontend file selector will use full MIME types for better OS dialog compatibility.
> - Full Drag & Drop handlers will be added to the document and image upload panels to prevent browser navigation issues.

---

## Proposed Changes

### 1. Integration with Vite Dev Server

#### [MODIFY] [vite.config.js](file:///c:/Users/USER/Desktop/mcqmaker/vite.config.js)
- Import `multer`, `pdf-parse`, and `mammoth` using the Node `createRequire` helper.
- Add a custom Vite plugin implementing `configureServer` that:
  - Intercepts requests on `/api/extract`.
  - Parses the uploaded file using `multer.memoryStorage()`.
  - Extracts text from PDF (`pdf-parse`) and DOCX (`mammoth`).
  - Cleans the text and returns it as a JSON response (`{ text: "..." }`).

#### [DELETE] [server.js](file:///c:/Users/USER/Desktop/mcqmaker/server.js)
- Remove `server.js` since Vite will now natively handle the extraction requests.

### 2. Frontend Components and UI Improvements

#### [MODIFY] [QuizGenerator.jsx](file:///c:/Users/USER/Desktop/mcqmaker/src/components/QuizGenerator.jsx)
- Update the `/api/extract` fetch URL to be relative `/api/extract` (proxied naturally by Vite dev server).
- Enhance the `<input type="file" />` `accept` attribute to include explicit MIME types: `accept=".txt,.md,.json,.pdf,.docx,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"`.
- Implement `onDragOver`, `onDragLeave`, and `onDrop` event handlers on the Drag & Drop area:
  - Highlight the drag area with CSS visual states when dragging over.
  - Intercept dropped files and pass them to the file handler (`handleDocChange` or `handleImageChange`).

---

## Verification Plan

### Automated Tests
- Run `npm run lint` to verify syntax.

### Manual Verification
1. **Start Vite Server**:
   - Run `npm run dev`.
2. **File Browsing**:
   - Click "Browse" and check that PDF and DOCX documents are selectable in the OS file chooser.
3. **Drag and Drop**:
   - Drag a PDF or DOCX file and drop it onto the upload area. Verify that it gets successfully staged.
4. **Compile Test**:
   - Compile a quiz from a PDF/DOCX and ensure the extraction middleware succeeds and MCQs are generated.
