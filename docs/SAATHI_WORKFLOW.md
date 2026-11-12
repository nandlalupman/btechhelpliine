# BTech Saathi

BTech Saathi is a floating, guide-based chatbot on public pages and the student dashboard/login flows. It provides English/Hindi guidance from the existing published guides through `POST /api/tools/saathi`. It does not call a paid LLM, make eligibility decisions, predict admission or claim current seat availability. Chat messages stay in the page session and are not saved as a transcript. Links point to the relevant tools and official sources.

## Student menu

The menu offers college discovery, historical ranks, fees/budget guidance, scholarships, callback requests, private messages/replies, published appointment slots and the existing team telephone link. The callback form is opened by an explicit student action. Guide replies never silently submit a callback request.

The student provides name, Indian mobile number, email, topic, optional branch/state/question and preferred time in IST. Contact consent is required and partner sharing stays off. The widget confirms a saved request only after a successful database response. It shows the private tracking code and a link to the request/replies. The existing private-reference helper saves only the reference on the browser; contact form details and chat history are not saved in browser storage. Storage failures show a copy-code warning.

The preferred time is a preference, not a booked callback. A human team member places the call. The browser's telephone link opens its configured calling handler only when clicked. No automatic calling/SMS service is introduced.

## Team workflow

1. Open `/inbox/` as admin and select **Callbacks only**.
2. Callback leads have `requestType=callback`, a **Callback request · BTech Saathi** subject and `source=saathi_callback`. The server assigns these fields rather than trusting a supplied source string. Older counselling leads retain their current type/default.
3. Review contact consent, topic, contact details and preferred time. Assign an authorised counsellor and set a follow-up time where useful.
4. The assigned counsellor can view the request, call the student manually, update progress (`contacted`, `in_progress`, `counselled`, etc.), retain internal notes and send private replies. The existing permissions restrict counsellors to their assigned requests.
5. Students can follow the request using their account or private tracking code. Other students cannot open it. Internal notes stay private to the team.

Callback confirmation uses the existing lead email delivery path; a database success does not promise successful inbox delivery or a confirmed call. Automated tests use the local mail outbox. Real mail delivery needs a real-inbox check.

## Maintenance and validation

- Shared markup: `server/views/saathi.js`; styling/client: `public/saathi.css` and `public/saathi.js`.
- Guide routing: `server/services/saathi.js`; authored answers remain in the existing help service.
- Run `npm run build:saathi` after markup changes to refresh the existing standalone account pages, and `npm run build:home` to refresh the static homepage fallback.
- Widget is excluded from team inbox/staff workspace/local inbox and hidden in printouts. It is a nonmodal dialog with keyboard Escape/close, focus return, live statuses and required labels/consent.
- Tests exercise bilingual/unsupported guidance, validation, widget presence, keyboard/menu behavior, duplicate-submit prevention, consent, failed-save messaging, private-reference storage, isolated MongoDB persistence, queue filters, assignment and private team replies. These checks do not certify mobile visual layout or real telephone/mail delivery.
