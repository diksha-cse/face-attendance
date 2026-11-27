 FaceAttend

A face recognition attendance system. Admins register faces, and people mark attendance by looking at the camera. Built with Node.js, Express, MongoDB and face-api.js.

Live demo:https://face-attendance-d57g.onrender.com

 Features

. Face recognition check-in and check-out (the second scan after a minimum gap marks check-out)
. One attendance record per person per day, enforced by a unique database index
. Late tracking (after a configurable time, default 09:30)
. Dashboard with total, present, absent and late counts, plus an absent list
. Monthly report with present days, late days and attendance percentage
. CSV export of attendance by date range, and of the monthly report
. Admin tools: add, edit and delete people, save and reset face samples
. Role-based login (Admin and Teacher) with token authentication
. Optional blink liveness check (switch `USE_BLINK` in `public/index.html`)

 Tech stack

. Backend: Node.js, Express, Mongoose
. Database: MongoDB (Atlas)
. Frontend: HTML, CSS, vanilla JavaScript
. Face recognition: [face-api.js](https://github.com/vladmandic/face-api) (runs in the browser; the server compares 128-number face descriptors)

 How it works

1. The browser detects a face and converts it into a 128-number descriptor.
2. The server compares it with every saved descriptor using Euclidean distance.
3. If the closest match is under the threshold (0.5), attendance is marked for that person.

 Run locally

git clone https://github.com/diksha-cse/face-attendance.git
cd face-attendance
npm install

Create a .env file in the project root:

MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key

Create the first admin, then start the server:

node createAdmin.js
node server.js

 Project structure
 
middleware/   login and role check
models/       Person, Attendance, User
public/       index.html (frontend)
routes/       auth and attendance routes
server.js     app entry and people routes

 Configuration

• Late after: LATE_AFTER in routes/attendance.js (default 09:30:00)
• Minimum gap for check-out: MIN_GAP_MIN in routes/attendance.js (default 30 minutes)
• Match threshold: THRESHOLD in routes/attendance.js (default 0.5)
• Blink check: USE_BLINK in public/index.html (default false)

 Privacy

Only numeric face descriptors are stored, not photos. Register only people who have agreed to it.

 Author

Diksha Kumari
Github: @diksha-cse
