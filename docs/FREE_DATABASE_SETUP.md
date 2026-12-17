# Existing free database and deployment

Reviewed 17 December 2026. Production `/health` returned HTTP 200 with `db: connected`.
The existing Atlas cluster can stay in use; these code changes do not migrate or delete data.
No paid resources were created.

## Connection safeguards in this revision

- Reuse the Mongoose connection and share concurrent connection attempts.
- Default application pool: 5 connections per server per app process; configurable from 1 to 10 using `MONGODB_MAX_POOL_SIZE`.
- No minimum application pool, idle expiry after 30 seconds, bounded connection creation and a 10-second pool wait timeout.
- Requests for CSS, JavaScript and image assets do not initialise a database connection.

Pool size is not the total Atlas connection count: monitoring connections, replica-set nodes and multiple running processes also contribute. Free capacity remains finite.

## Required hosting access

GitHub's check for commit `43e8460` explicitly reported `Deployment was blocked`:
https://vercel.com/nandudiwan/btechhelpliine/BuMUWXHXkk4mWXLi4ySvaSdFGY88

The available browser session belonged to a different Vercel account and the project page returned an account-access 404. The precise private deployment-block reason is not available from that session.

1. Sign into the Vercel account that owns the `nandudiwan/btechhelpliine` project.
2. Open the blocked deployment and resolve its displayed reason. For a private repository on Hobby, check that the commit author's GitHub account (`nandlalupman`) is connected to the project owner's Vercel account. Keep the repository's chosen visibility.
3. Redeploy the latest `main` commit. Retain the existing production `MONGODB_URI`, JWT and email environment variables. Set `MONGODB_MAX_POOL_SIZE=5` if an explicit value is wanted; otherwise code defaults to 5.
4. Verify deployment status is Ready, `/health` reports connected, the new logo loads, the dashboard includes college/branch review fields and the Arya card displays the supplied logo.
5. In Atlas, check Connections across all three nodes and open alerts after deployment under ordinary traffic. Do not suppress the alert just to hide an issue. Close unneeded development/database clients normally.

Do not paste database credentials into chat. A new database is not required for the student review fields; Mongoose saves them in the existing StudentStory collection when students submit.

Reference: https://www.mongodb.com/docs/drivers/node/current/connect/connection-options/connection-pools/
