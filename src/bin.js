#!/usr/bin/env node

import fs from "fs"
import ch from "child_process"
import path from "path"
import { fileURLToPath } from "url"

const args = process.argv.slice(2)

const exitWithMsg = (msg) => {
  console.log(msg)
  process.exit(0)
}

if (args[0] === "--help") {
  exitWithMsg(`
Usage: purs-node [node options] [--output output] [ -- ] Module.Name[:mainFn] [arguments]

Options:  
  --help                              show this help
  --output                            output directory
  --                                  indicate the end of node options  
  `)
}

const mnRegEx = /^[A-Z][a-zA-Z\d]*(?:\.[A-Z][a-zA-Z\d]*)*$/

const parseModuleArg = (/**@type string*/ arg) => {
  const split = arg.split(":")
  if (mnRegEx.test(split[0])) {
    return { mn: split[0], main: split[1] || "main" }
  } else {
    return null
  }
}
const endIdx = args.indexOf("--")
const moduleArgIdx =
  endIdx >= 0
    ? endIdx + 1
    : args.findIndex((arg) => parseModuleArg(arg) !== null)

const mArg = args[moduleArgIdx]
const parsed = mArg ? parseModuleArg(mArg) : null

if (parsed === null) {
  exitWithMsg("Could not find module name argument.")
}

const { mn, main } = parsed

const appArgs = args.slice(moduleArgIdx + 1)
const nodeArgs = args.slice(0, moduleArgIdx)

const outputArgIdx = nodeArgs.findIndex((arg) => arg === "--output")

const output =
  // Here is mutation of nodeArgs.
  outputArgIdx >= 0 ? nodeArgs.splice(outputArgIdx, 2)[1] : "output"

const dir = process.cwd()

const mainPath = path.join(dir, output, mn, "index.js")

if (!fs.existsSync(mainPath)) {
  exitWithMsg(["Module output path", mainPath, "not found."].join(" "))
}

const mainPathNormalized = mainPath.replace(/\\/g, "/")

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const entryPath = path.join(__dirname, "run.js")

const cmd = [
  "node",
  ...nodeArgs,
  entryPath,
  mainPathNormalized,
  main,
  ...appArgs,
].join(" ")

ch.execSync(cmd, { stdio: "inherit" })
