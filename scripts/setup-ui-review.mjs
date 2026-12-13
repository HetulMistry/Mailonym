import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const skills = [
  {
    name: "unslop",
    repository: "https://github.com/heydamir/unslop.git",
    revision: "896748a3220f50b16070b065941d9abba9e9b4f3",
  },
  {
    name: "unslop-anything",
    repository: "https://github.com/erkamyaman/unslop-anything.git",
    revision: "71b4bbdb658120789fca725e68675f0f137b3aab",
  },
];

const skillsDirectory = fileURLToPath(new URL("../.agents/skills/", import.meta.url));
const revisionFile = ".mailonym-revision";

function withTemporaryDirectory(parent, action) {
  const root = realpathSync(parent);
  const directory = mkdtempSync(join(root, "mailonym-ui-review-"));
  try {
    return action(directory);
  } finally {
    if (dirname(realpathSync(directory)) === root) {
      rmSync(directory, { recursive: true, force: true });
    }
  }
}

function install({ name, repository, revision }) {
  const destination = join(skillsDirectory, name);
  const marker = join(destination, revisionFile);
  if (existsSync(destination)) {
    if (
      existsSync(marker) &&
      existsSync(join(destination, "SKILL.md")) &&
      readFileSync(marker, "utf8").trim() === revision
    ) {
      console.log(`${name} is already installed at ${revision}.`);
      return;
    }
    throw new Error(`${destination} already exists without the expected revision. Review that copy before replacing it.`);
  }

  withTemporaryDirectory(tmpdir(), (checkout) => {
    const git = (...args) =>
      execFileSync("git", ["-c", `safe.directory=${checkout}`, ...args], {
        cwd: checkout,
        stdio: "inherit",
      });
    const source = join("skills", name);
    git("init", "--quiet", "--object-format=sha1");
    git("fetch", "--quiet", "--depth=1", "--no-tags", repository, revision);
    git("restore", `--source=${revision}`, "--worktree", "--", `skills/${name}`, "LICENSE");
    if (!existsSync(join(checkout, source, "SKILL.md"))) {
      throw new Error(`${name} is missing SKILL.md at ${revision}.`);
    }

    mkdirSync(skillsDirectory, { recursive: true });
    withTemporaryDirectory(skillsDirectory, (staging) => {
      const stagedSkill = join(staging, name);
      cpSync(join(checkout, source), stagedSkill, { recursive: true });
      copyFileSync(join(checkout, "LICENSE"), join(stagedSkill, "LICENSE"));
      writeFileSync(join(stagedSkill, revisionFile), `${revision}\n`);
      renameSync(stagedSkill, destination);
    });
  });
  console.log(`Installed ${name} at ${revision}.`);
}

try {
  for (const skill of skills) install(skill);
} catch (error) {
  console.error(`UI review setup failed. ${error.message}`);
  process.exitCode = 1;
}
