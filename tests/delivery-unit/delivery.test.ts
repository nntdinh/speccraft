import { it, expect, afterEach } from "vitest";
import { existsSync, mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { spawnSync, execFileSync } from "node:child_process";
import path from "node:path";
import os from "node:os";
import { initProject } from "../../src/core/scaffold.js";
const dirs:string[] = [];
function temp(){
  const cwd = mkdtempSync(path.join(os.tmpdir(),"delivery-unit-"));
  dirs.push(cwd);
  return cwd;
}
afterEach(()=>{for (const dir of dirs.splice(0)) rmSync(dir,{recursive:true,force:true})});
it("separates templates, migrates only originals and preserves custom files",()=>{
  const cwd=temp();
  mkdirSync(path.join(cwd,"docs/modules/_template"),{recursive:true});
  mkdirSync(path.join(cwd,"docs/design/screens"),{recursive:true});
  const old=path.join(cwd,"docs/modules/_template/MODULE.md");
  const custom=path.join(cwd,"docs/design/screens/SCREEN_TEMPLATE.md");
  writeFileSync(old,readFileSync("templates/module/MODULE.md"));
  writeFileSync(custom,"private");
  initProject({cwd,migrateTemplates:true});
  expect(existsSync(old)).toBe(false);
  expect(readFileSync(custom,"utf8")).toBe("private");
  expect(existsSync(path.join(cwd,"templates/adr/0001-template.md"))).toBe(true);
  expect(existsSync(path.join(cwd,".agents/skills/speccraft-component-ref/SKILL.md"))).toBe(true);
  expect(initProject({cwd}).createdFiles).toEqual([]);
});
it("generates only the requested component, detects stale reads and keeps used entries", async()=>{
  const cwd=temp();
  initProject({cwd});
  const {component}=await import("../../src/core/component.js");
  const base=path.join(cwd,".speccraft/component-ref");
  const file=path.join(base,"all-components.html");
  const block='<!-- component:ok -->\r\n<!-- {"name":"Đúng","status":"used","source":"a.ts"} -->\r\n<style>.ok{}</style><b>Đúng</b>\r\n<!-- /component:ok -->';
  const html='Cỡ chữ\r\n'+block+'<!-- component:ok-big --><!-- {"name":"other","status":"planned"} --><i>hidden</i><!-- /component:ok-big -->';
  writeFileSync(file,html);
  await component(cwd,"sync");
  await component(cwd,"build");
  await component(cwd,"check");
  const guide=readFileSync(path.join(cwd,".speccraft/rules/design-guideline.md"),"utf8");
  expect(guide).toContain("| Đúng |");
  expect(guide).not.toContain("ok-big");
  const read=()=>spawnSync(process.execPath,["scripts/get-component.mjs","ok"],{cwd,encoding:"utf8"});
  expect(read().stdout.trim()).toEqual("<style>.ok{}</style><b>Đúng</b>");
  expect(await component(cwd,"get","ok")).toEqual({tag:"ok",html:read().stdout.trim()});
  const {components}=JSON.parse(readFileSync(path.join(base,"registry.json"),"utf8"));
  expect(components[0].offset).toBe(Buffer.byteLength("Cỡ chữ\r\n"));
  expect(components[0].length).toBe(Buffer.byteLength(block));
  for(const bad of [html+block,block.replace("/component:ok","/component:xx"),block.replace("<style>",block)]){
    writeFileSync(file,bad);
    await expect(component(cwd,"build")).rejects.toThrow();
    expect(read().status).toBe(1);
    expect(read().stdout).toBe("");
  }
});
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
