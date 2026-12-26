// Refreshes the page after nodemon restarts the server. In production the
// address does not exist, so the browser gives up after one request.
let startId;
new EventSource('/__dev/reload').onmessage = ({ data }) => {
  if (startId && startId !== data) location.reload();
  startId = data;
};
