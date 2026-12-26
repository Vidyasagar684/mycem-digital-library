# MSR-MyCEM Digital Library — Complete Portal Package (v4)

## Included in this package
- Responsive public digital library portal with MSR-MyCEM branding and logo.
- Existing academic resources and links, including New Arrivals, VTU resources, previous question papers, research support and open-access resources.
- Library statistics panel with current overall figures: 10,633 books/volumes, 1,250 titles and 32 new-arrival volumes/copies. Department-wise volume counts are intentionally not invented; enter verified figures through the administrator panel.
- Notices and circulars section backed by Firestore.
- Newspaper Clippings Archive connected to the published Google Sheets CSV feed, with search and category filtering and Google Drive PDF links.
- Firebase Email/Password administrator sign-in and dashboard for the two authorised library accounts.
- Firestore rules restricting content changes to the two listed administrators.
- Google Analytics 4 integration point using the supplied Measurement ID.
- PWA manifest, icons and service worker.
- Koha OPAC integration is intentionally deferred until the institution's Koha upgrade is complete.

## Institution configuration already included
Firebase project: `msr-mycem-digital-library`

Administrator email allowlist:
- `Librarian@mycem.edu.in`
- `mycemlibrary80@gmail.com`

Library hours: Monday–Saturday, 9:00 AM–5:00 PM
Library contact: `Librarian@mycem.edu.in`

The Firebase browser configuration in `config.js` is a public web-app configuration, not a service-account secret. Never add service-account JSON, private keys or passwords to this repository.

## Firebase requirements
1. In Firebase Authentication, enable Email/Password and ensure the two administrator accounts exist.
2. Create/retain the Cloud Firestore database.
3. Publish the included `firestore.rules` in Firebase Console → Firestore Database → Rules.
4. The rules allow public reads only for the portal's public content collections (`publicContent`, `notices`, `clippings`) and restrict writes to the two administrator emails.
5. Do not store confidential or personal records in these public-read collections.

### Firebase Storage limitation
Firebase Storage uploads may require upgrading the project to the Blaze billing plan. Do not upgrade unless the institution has approved billing. The clipping dashboard also accepts a public HTTPS file URL, so for now upload PDFs/images manually to the library Google Drive, set sharing to **Anyone with the link – Viewer**, and paste that link into the clipping form if using the Firebase clipping form. The main public Newspaper Clippings archive reads from Google Sheets + Drive and does not require Firebase Storage uploads.

## New Arrivals — Google Sheets workflow
The portal displays up to 12 latest books from the configured New Arrivals spreadsheet. The first row must contain `Title` or `Book Title`. Optional supported columns include `Author`, `Department` / `Branch`, `Accession No.`, `Date` / `Arrival Date`, and `Cover Page Link` / `Cover Image` / `Image URL`. Google Drive cover images must be shared as **Anyone with the link – Viewer**. The portal uses the spreadsheet's public GViz CSV endpoint; if that endpoint is blocked by the sheet's sharing settings, publish the sheet to the web and set `googleSheet.newArrivalsCsv` in `config.js` to its CSV URL.

## Newspaper Clippings — Google Sheets workflow
The live CSV feed is already configured in `config.js`:
`googleSheet.newspaperClippingsCsv`

Expected header columns:
1. Sl. No.
2. Newspaper Name
3. Publication Date
4. Headline
5. Category
6. File Type
7. Google Drive PDF Link
8. Uploaded On

Workflow:
1. Upload the PDF/image into the `01 – Newspaper Clippings` Google Drive folder.
2. Set the file to **Anyone with the link – Viewer**.
3. Add the metadata and Drive share link as a new row in the Newspaper Clippings Google Sheet.
4. Keep the sheet published as CSV and automatic republishing enabled.
5. The portal fetches the CSV when a visitor opens the page. Image rows use Google Drive thumbnail URLs for previews; PDF rows remain clickable document links. Set the File Type column to Image for image files and PDF for PDFs.

Do not add confidential documents to this public sheet or its linked Drive folder.

## Administrator dashboard
1. Open the public portal and select **Administrator access** at the bottom.
2. Sign in with one of the two authorised Firebase accounts.
3. Use **Statistics** to enter total volumes, titles and department-wise figures. Enter one department per line in this format:
   `Department name | volume count`
4. Use **Notices** to publish notices/circulars with audience, type, message and optional HTTPS attachment.
5. Use the Clippings tab for the Google Drive + Google Sheets workflow. Firebase Storage uploads are disabled; the public archive reads the published spreadsheet CSV feed.

The dashboard is a frontend interface; Firestore rules enforce administrator write access. Newspaper clipping files are hosted in Google Drive and their metadata is maintained in the Google Sheet; the website does not upload clipping files to Firebase Storage. Do not share administrator passwords.

## Google Analytics
The GA4 Measurement ID `G-JW3Z1JLCM3` is configured in `config.js`. The portal sends standard page views plus `library_section_view` and `library_navigation` events. Verify incoming traffic in Analytics → Reports → Realtime and page activity in Reports → Engagement → Pages and screens. Ad blockers, browser privacy settings or an incorrect GA4 property can prevent some visits from appearing. Analytics reports aggregate website activity; they are not an individual student tracking system.

## GitHub Pages deployment
1. Back up the current GitHub repository.
2. Extract this ZIP.
3. Upload/replace all files in the repository's published root (keep the files at the root, not inside an extra nested folder).
4. Commit the changes to the branch/folder configured for GitHub Pages.
5. Open the published website and hard-refresh with `Ctrl + Shift + R`.
6. Test the public resource links, newspaper archive, statistics and notice areas.
7. Test administrator sign-in using each authorised account.

## Not yet included / pending institutional work
- Koha OPAC live integration (deferred until the Koha upgrade is complete).
- Automated Google Drive file upload from the admin panel; the current supported workflow is manual Drive upload + paste the public link into the sheet.
- Department-wise collection numbers must be entered from verified library records.
- Firebase Storage direct uploads are subject to the project's current billing-plan requirements.
- This package has been checked for archive integrity and JavaScript syntax, but the live Firebase login, live CSV fetch and GitHub Pages deployment must still be tested in the institution's browser/environment.


## PWA update behavior (v5)
The service worker cache is now `mycem-library-v9`. App files are fetched from the network first, with cached copies used offline. The app checks for updates on load and offers an update action when a new service worker is waiting. After first deploying this package, ask existing installed-app users to close and reopen the app once; uninstalling/reinstalling should not normally be necessary.

## Deployment validation
1. Upload the contents of this folder to the GitHub Pages publishing root.
2. Test New Arrivals and newspaper previews in a private browser.
3. Test an already-installed app by closing and reopening it.
4. Visit from a phone on mobile data and check GA4 Realtime. Disable ad-blocking during the test.
5. Analytics are aggregate usage reports, not individual student tracking.


## v6 image-feed fixes
The v6 build reads New Arrivals and Newspaper Clippings directly from the two supplied Google Sheets using CSV export endpoints. The `Cover Page Link` column is supported. Newspaper PDF entries now show an embedded Google Drive PDF preview; image entries show image thumbnails. Make sure each individual Drive file is shared as Anyone with the link – Viewer.


### v8 – New Arrivals Cover Page header fix
- Recognizes the exact Google Sheets heading `Cover page` in addition to existing cover URL headings.
- Adds a fallback Google Drive image URL when the thumbnail endpoint fails.
- Service worker cache bumped to v11.
\n\n## v20 - mobile media and multi-format clipping previews\n- Book covers and newspaper images use multiple Google Drive preview URL fallbacks.\n- Newspaper clipping rows infer image/PDF/Office formats from File Type and filename extension.\n- PDFs, Office documents, and other non-image files use the Google Drive preview frame when supported; the Open/Download link is always provided.\n- Share each Drive file as Anyone with the link - Viewer. Google Drive cannot preview every file type; unsupported formats remain accessible through Open/Download.\n- Deploy all files together at the GitHub Pages publishing root. Existing installed users should close and reopen the app while online; the updated service worker checks for newer files.\n

## v21 - Branded service pages and update flow
- Previous Year Question Papers now opens `services.html#previous-year-papers`. Students choose one of the six departments and Semester 1-8, then open the shared Google Drive question-paper folder. The supplied project contains only the central folder URL, not individual department/semester folder URLs; the student selects the matching subfolder inside Drive. If the library later provides each subfolder URL, it can be configured for direct filtered opening.
- Drillbit and Research Paper Request cards open branded MSR-MyCEM service pages with the existing Google Forms embedded. The original Google Forms remain the submission backends and direct-open links are provided if embedding is blocked.
- Ask the Librarian now lists Vidyasagar R J and Mr. Mahadewaswamy with their supplied email addresses.
- Suggest a Book remains unchanged. The Recommend a Book link stays in its existing Make the Library Better card and points to the same canonical URL as Suggest a Book.
- Deploy all files in the folder, including `services.html`, to the GitHub Pages publishing root. Do not upload only the HTML file.
- Existing installed PWA users should connect to the internet and reopen the app. A waiting update can be activated using the Update now prompt.
