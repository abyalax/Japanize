#!/usr/bin/env node
import React from "react";
import { render } from "ink";
import { App } from "./App.js";
import { initContext } from "./lib/db.js";

const dataArg = process.argv.slice(2).find((a) => !a.startsWith("-"));
const app = initContext(dataArg);

render(<App app={app} />);
