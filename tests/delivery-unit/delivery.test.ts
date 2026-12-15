import { it, expect, afterEach } from "vitest";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { spawnSync, execFileSync } from "node:child_process";
import path from "node:path";
import os from "node:os";

const dirs:string[] = [];
function temp(){
  const cwd = mkdtempSync(path.join(os.tmpdir(),"delivery-unit-"));
  dirs.push(cwd);
  return cwd;
}
afterEach(()=>{for (const dir of dirs.splice(0)) rmSync(dir,{recursive:true,force:true})});
it("plans release without hooks and refuses sensitive file selection",()=>{
  const cwd=temp();
  const env: NodeJS.ProcessEnv = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_"))
  );
  env.GIT_CONFIG_NOSYSTEM = "1";
  env.GIT_CONFIG_GLOBAL = path.join(cwd, "empty-config");
  env.GIT_ALLOW_PROTOCOL = "file";
  const git=(...args:string[])=>execFileSync("git",args,{cwd,env,encoding:"utf8"});
  git("init","-b","main");
  writeFileSync(path.join(cwd,"package.json"),JSON.stringify({version:"1.2.3",scripts:{version:"exit 1"}}));
  git("add","package.json");
  git("-c","user.email=unit@example.org","-c","user.name=Unit","commit","-m","base");
  const run=(...args:string[])=>spawnSync(process.execPath,[path.resolve("scripts/git-flow.mjs"),...args],{cwd,env,encoding:"utf8"});
  expect(run("check").status).toBe(0);
  for (const [part,v] of [["patch","1.2.4"],["minor","1.3.0"],["major","2.0.0"]]) {
    expect(run("release",part).stdout).toContain(v);
  }
  expect(git("status","--porcelain")).toBe("");
  writeFileSync(path.join(cwd,".env"),"secret");
  expect(run("commit-push","--message","no","--",".env").status).toBe(1);
},15000);
