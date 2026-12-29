#!/bin/bash
set -euo pipefail

yarn nodemon --watch 'src/*.ts' --exec tsx src/startServer.ts
