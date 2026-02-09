# KAI Local Run

**Standalone orchestrator** to run the [Konveyor KAI](https://github.com/konveyor/kai) MCP server with **Ollama** (LLM) and **SQLite** (database) via **Podman Compose**. Uses Node/npm only; no need to be inside the KAI repo.

Clone this repo, set up `.env`, run **one** build command (clone KAI into `./repo`, ensure deploy files, build images), then start the stack. If the cloned KAI repo doesn’t include the Ollama+SQLite compose file (e.g. upstream konveyor/kai), the build copies them from this repo’s `compose/` into the deploy directory.

---

## Prerequisites

- **Node.js 18+** and **npm**
- **Git**
- **Podman** (with `podman compose` or `podman-compose`)

---

## Quick start

1. **Clone this repo** and go to its root:

   ```bash
   cd /path/to/kai-local
   ```

2. **Create `.env`** from the example and set model and optional data paths:

   ```bash
   cp .env.example .env
   # Edit .env: MODEL, KAI_LLM_PARAMS; optionally OLLAMA_DATA_DIR, KAI_DATA_DIR, KAI_REPO_URL
   ```

3. **One-time setup and build** (clones KAI into `./repo`, copies compose/Clientfile into deploy if missing, then builds images). On a clean install, follow **Clean install** below first (remove data dirs), then:

   ```bash
   npm run build
   ```

4. **Start the stack and pull the model** (one command, non-interactive):

   ```bash
   npm run start
   ```

   Containers start, then the default or last-used model is pulled. No interactive Ollama chat.

5. **Stop when done:**

   ```bash
   npm run down
   ```

**Clean install:** For a fresh setup (or after cloning this repo), remove any existing data directories before building so they are recreated with correct permissions and the MCP server can create the SQLite DB:

```bash
npm run down
rm -rf repo/kai_mcp_solution_server/tools/deploy/kai-data repo/kai_mcp_solution_server/tools/deploy/ollama-data
npm run build
npm run start
```

(If you use custom `KAI_DATA_DIR` or `OLLAMA_DATA_DIR` in `.env`, remove those directories instead.)

---

## NPM scripts

| Script                        | Description                                                                                                                                                                                                             |
|-------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `npm run build`               | **One-time setup.** Clone KAI into `./repo`, copy compose file and Clientfile into deploy if the clone doesn’t have them (e.g. upstream KAI), then build images. Run once after cloning this repo.                      |
| `npm run build-images`        | Build images only (assumes repo and deploy files exist). Use if you only changed code in `repo/` and want to rebuild.                                                                                                   |
| `npm run clone`               | Clone KAI into `./repo` (uses `KAI_REPO_URL` from env). Skips if `repo/` already exists. Normally run via `npm run build`.                                                                                              |
| `npm run ensure-deploy-files` | If `repo/.../deploy/` is missing the ollama-sqlite compose file, copy from this repo’s `compose/`. Normally run via `npm run build`.                                                                                    |
| `npm run up`                  | Start Ollama and KAI MCP server containers only (background).                                                                                                                                                           |
| `npm run start`               | **Recommended.** Start containers, wait for Ollama, then pull the default/last-used model (non-interactive). Single command instead of `up` + `pull-model`.                                                             |
| `npm run down`                | Stop and remove containers.                                                                                                                                                                                             |
| `npm run pull-model`          | Pull the current model in the Ollama container (non-interactive). Uses `MODEL` from env, `.last-model`, or `.env`; updates `.last-model` and `.env` after pull. To switch model: `MODEL=qwen2.5:3b npm run pull-model`. |
| `npm run client`              | Run the KAI test client container once (optional; not required for normal use).                                                                                                                                         |
| `npm run setup`               | Alias for `npm run build`.                                                                                                                                                                                              |
| `npm run logs`                | Stream compose logs (`podman compose logs -f`).                                                                                                                                                                         |

---

## .env and data paths

Copy `.env.example` to `.env` and adjust. The compose file is invoked with `--env-file` pointing at this `.env`, so variables are available to the stack.

### Model (LLM)

| Variable           | Purpose                                                                                                                                                                                                                                                                                            |
|--------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `MODEL`            | Model name for `pull-model` and `start` (e.g. `llama3.2`, `qwen2.5:3b`). Resolution order: env `MODEL` → `.last-model` file → `MODEL=` in `.env` → default `llama3.2`. After a successful pull, the chosen model is written to `.last-model` and `MODEL` / `KAI_LLM_PARAMS` in `.env` are updated. |
| `KAI_LLM_PARAMS`   | JSON passed to the KAI MCP server for the LLM (e.g. `{"model": "llama3.2", "model_provider": "ollama"}`). Kept in sync with the last-used model when you run `pull-model` or `start`.                                                                                                              |

### Data paths (bind mounts)

Ollama models and the SQLite DB are stored on the host in directories you can see and back up. Defaults are relative to the compose file directory (`repo/kai_mcp_solution_server/tools/deploy/`).

| Variable          | Purpose                                                                                                                            |
|-------------------|------------------------------------------------------------------------------------------------------------------------------------|
| `OLLAMA_DATA_DIR` | Host path for Ollama models. Default: `./ollama-data` (relative to the compose file). Example: `OLLAMA_DATA_DIR=$HOME/ollama-kai`. |
| `KAI_DATA_DIR`    | Host path for the KAI SQLite DB directory; the file is `kai.db`. Default: `./kai-data`. Example: `KAI_DATA_DIR=$HOME/kai-db`.      |

Set these in `.env` (or export them) before `npm run start` or `npm run up` so the compose stack uses your paths.

### Optional

| Variable                | Purpose                                                                                                                                                                                        |
|-------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `COMPOSE_PROJECT_NAME`  | Podman Compose project name (default `kai-local`). Must be the same for `up`, `run`, and `down` so the client container can resolve `kai-mcp-server` on the same network.                      |
| `KAI_REPO_URL`          | Git URL to clone instead of upstream KAI (e.g. your fork). Used by `npm run clone`.                                                                                                            |
| `KAI_COMPOSE_YAML_PATH` | Path to the podman-compose SQLite YAML (relative to this repo root). Default: `repo/kai_mcp_solution_server/tools/deploy/podman-compose.ollama-sqlite.yml`. Use if KAI moves the compose file. |
| `KAI_CLIENTFILE_PATH`   | Path to the Clientfile for the client image (relative to `kai_mcp_solution_server/`). Default: `tools/deploy/Clientfile`. Use if KAI moves the Clientfile.                                     |
| `MOUNT_PATH`            | Passed to KAI server (default `/`).                                                                                                                                                            |

---

## Directory layout (standalone repo)

```
kai-local/                    # this repo (orchestrator root)
├── package.json
├── .env                       # from .env.example; not committed
├── .env.example
├── .gitignore
├── compose/                   # fallback: copied into repo/.../deploy/ if clone doesn’t have them
│   ├── podman-compose.ollama-sqlite.yml
│   └── Clientfile
├── scripts/
│   ├── clone.js
│   ├── ensure-deploy-files.js
│   ├── compose.js
│   ├── model-utils.js
│   ├── pull-model.js
│   └── start.js
└── repo/                      # created by npm run clone
    └── kai_mcp_solution_server/
        └── tools/deploy/
            ├── ollama-data/   # if using default OLLAMA_DATA_DIR
            ├── kai-data/      # if using default KAI_DATA_DIR; kai.db inside
            ├── podman-compose.ollama-sqlite.yml
            ├── Clientfile
            └── ...
```

---

## Where data is stored

- **Ollama models:** Bind-mounted directory. Default: `repo/kai_mcp_solution_server/tools/deploy/ollama-data`. Override with `OLLAMA_DATA_DIR` in `.env`.
- **SQLite DB:** Bind-mounted directory; file is `kai.db`. Default: `repo/kai_mcp_solution_server/tools/deploy/kai-data`. Override with `KAI_DATA_DIR` in `.env`.

Both paths are on the host so you can search, back up, or point to existing data.

---

## Using a different KAI repo (fork)

Set the clone URL in `.env` (e.g. `KAI_REPO_URL=https://github.com/your-org/kai.git`) or export it, then run the one-time build:

```bash
export KAI_REPO_URL=https://github.com/your-org/kai.git
npm run build
```

---

## Troubleshooting

**`curl http://localhost:8000/` returns `000` or `kai-mcp-server` is missing from `podman ps`**  
- The MCP server may be exiting on startup. `npm run start` creates the SQLite/Ollama data dirs and makes them writable, starts Ollama first and pulls the model, then starts the MCP server. If you see **`unable to open database file`** in `podman logs kai-mcp-server`, remove the data directories so they are recreated with correct permissions: `npm run down` then `rm -rf repo/kai_mcp_solution_server/tools/deploy/kai-data repo/kai_mcp_solution_server/tools/deploy/ollama-data`, then `npm run start` again. (If you use custom `KAI_DATA_DIR`/`OLLAMA_DATA_DIR`, remove those paths instead.) If it still fails, run `podman ps -a` and `podman logs kai-mcp-server` to see the error.

**Client can’t reach `kai-mcp-server`**  
- All compose commands use the same project name (`COMPOSE_PROJECT_NAME`, default `kai-local`) so the client and server share a network. If you had containers from before that change, run `npm run down` then `npm run start` so everything uses the same project.

---

## Tear-down

```bash
npm run down
```

Then remove the data directories on disk if you want to free space (e.g. `ollama-data/` and `kai-data/` under `repo/.../deploy/`, or the paths you set with `OLLAMA_DATA_DIR` and `KAI_DATA_DIR`).
