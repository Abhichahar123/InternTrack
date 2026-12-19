// `npm run dev` from the project root: starts the API and the React app together.
// Uses only Node's built-in child_process module, so no extra library is needed.
const { spawn } = require('child_process');

const children = ['server', 'client'].map((folder) =>
  // shell: true makes `npm` work on Windows too; stdio: 'inherit' shows both logs in this terminal.
  spawn(`npm run dev --prefix ${folder}`, { stdio: 'inherit', shell: true })
);

// If one app stops (or crashes), stop the other as well so nothing keeps running.
for (const child of children) {
  child.on('exit', (code) => {
    children.filter((other) => other !== child).forEach((other) => other.kill());
    process.exitCode = code ?? 0;
  });
}
