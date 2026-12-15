const { spawn } = require("node:child_process");
const net = require("node:net");

const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const services = [
    { name: "backend", args: ["start", "--prefix", "backend"] },
    { name: "frontend", args: ["run", "dev", "--prefix", "frontend"] }
];

function isPortInUse(port) {
    return new Promise((resolve) => {
        const socket = net.createConnection({ host: "localhost", port });
        socket.once("connect", () => {
            socket.destroy();
            resolve(true);
        });
        socket.once("error", () => resolve(false));
    });
}

let stopping = false;
const children = [];

function stopServices(exitCode = 0) {
    if (stopping) return;
    stopping = true;
    for (const child of children) {
        if (!child.killed) child.kill();
    }
    process.exitCode = exitCode;
}

(async () => {
    // Reuse an already running Vite server. This lets `npm start` restore a
    // stopped backend when the frontend is still open in another terminal.
    const frontendRunning = await isPortInUse(5173);
    const servicesToStart = frontendRunning
        ? services.filter(({ name }) => name !== "frontend")
        : services;

    if (frontendRunning) {
        console.log("Frontend is already running on port 5173; starting the backend only.");
    }

    for (const { name, args } of servicesToStart) {
        const child = spawn(npmCommand, args, {
            stdio: "inherit",
            shell: process.platform === "win32"
        });
        children.push(child);

        child.on("error", (error) => {
            console.error(`Could not start ${name}: ${error.message}`);
            stopServices(1);
        });

        child.on("exit", (code) => {
            if (code !== null && code !== 0) {
                console.error(`${name} exited with code ${code}`);
                // A pre-existing Vite lock should not shut down the backend; the
                // frontend may already be running in another terminal.
                if (name !== "frontend") stopServices(code);
            }
        });
    }
})();

process.on("SIGINT", () => stopServices(0));
process.on("SIGTERM", () => stopServices(0));
