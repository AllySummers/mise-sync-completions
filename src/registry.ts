import {
  compdefFunction,
  fetchHttpCompletion,
  findBundledCompletion,
  githubRawUrls,
  runMiseCommand,
} from './completion-helpers.ts';
import {
  argcomplete,
  completions,
  completionsFlag,
  genCompletions,
  generateComplete,
  generateShell,
  ghStyle,
  standard,
  standardCommands,
} from './presets.ts';
import type {
  MiseToolInfo,
  RegistryEntry,
  RegistryHandlerEntry,
  RegistryMetadata,
  Shell,
  ShellCommandsEntry,
} from './shared.ts';

const QSV_COMPLETION_PATHS: Record<Shell, string> = {
  zsh: 'contrib/completions/examples/qsv.zsh',
  bash: 'contrib/completions/examples/qsv.bash',
  fish: 'contrib/completions/examples/qsv.fish',
};

/**
 * A tool that ships completion files in its download rather than generating them. `files` maps
 * each supported shell to a glob, relative to the install path, that matches its completion file.
 */
const bundled = (
  files: Partial<Record<Shell, string>>,
  metadata: RegistryMetadata = {},
): RegistryHandlerEntry => ({
  ...metadata,
  source: 'bundled',
  shells: Object.keys(files) as Shell[],
  handler: async (tool, shell) => await findBundledCompletion(tool.install_path, files, shell),
});

const trashCommand = (command: string): ShellCommandsEntry => ({
  providedBy: 'pipx:trash-cli',
  zsh: `${command} --print-completion zsh`,
  bash: `${command} --print-completion bash`,
});

export const tools: Record<string, RegistryEntry> = {
  // Core tools
  mise: standard,
  kubectl: standard,
  helm: standard,
  docker: standard,
  gh: ghStyle,
  glab: ghStyle,

  // Kubernetes ecosystem
  clusterctl: standard,
  cmctl: standard,
  k9s: standard,
  kind: standard,
  'kubectl-ai': {
    ...standardCommands('kubectl-ai'),
    aliases: ['github:GoogleCloudPlatform/kubectl-ai'],
    completionName: 'kubectl-ai',
  },
  minikube: standard,
  kustomize: standard,
  argocd: standard,
  flux: standard,
  istioctl: standard,
  k3d: standard,
  ko: standard,
  kubeseal: standard,
  linkerd: standard,
  nova: standard,
  // mise's registry lists this as `cilium-hubble`; the binary is `hubble`.
  hubble: standard,
  skaffold: standard,
  stern: standard,
  talosctl: standard,
  tilt: standard,
  velero: standard,

  // Rust ecosystem
  rustup: {
    providedBy: 'rust',
    zsh: 'rustup completions zsh',
    bash: 'rustup completions bash',
    fish: 'rustup completions fish',
  },
  deno: completions,
  starship: completions,
  uv: generateShell,
  uvx: {
    providedBy: 'uv',
    zsh: 'uvx --generate-shell-completion zsh',
    bash: 'uvx --generate-shell-completion bash',
    fish: 'uvx --generate-shell-completion fish',
  },
  ruff: generateShell,
  ty: generateShell,
  mdbook: completions,
  atuin: genCompletions,
  gitu: genCompletions,
  gitui: genCompletions,
  just: completionsFlag,
  watchexec: completionsFlag,
  usage: completionsFlag,

  // Python tools
  ipython: { ...argcomplete('ipython'), aliases: ['pipx:ipython'], completionName: 'ipython' },
  patool: { ...argcomplete('patool'), aliases: ['pipx:patool'], completionName: 'patool' },
  poetry: completions,
  ratarmount: {
    ...argcomplete('ratarmount'),
    aliases: ['pipx:ratarmount'],
    completionName: 'ratarmount',
  },
  // pdm prints a comment above `#compdef`, which stops zsh loading the file from fpath.
  pdm: {
    shells: ['zsh', 'bash', 'fish'],
    handler: async (tool, shell) => {
      const completion = await runMiseCommand(tool, ['pdm', 'completion', shell]);
      if (!completion || shell !== 'zsh') {
        return completion;
      }
      const start = completion.search(/^#compdef/m);
      return start === -1 ? null : completion.slice(start);
    },
  },

  // Cloud CLIs
  flyctl: standard,
  doctl: standard,
  railway: {
    ...standardCommands('railway'),
    completionName: 'railway',
  },
  supabase: completionsFlag,

  // Container tools
  cosign: standard,
  dive: standard,
  dockerfmt: {
    ...standardCommands('dockerfmt'),
    aliases: ['aqua:reteps/dockerfmt'],
    completionName: 'dockerfmt',
  },
  grype: standard,
  nerdctl: standard,
  oras: standard,
  pluto: standard,
  podman: standard,
  regctl: standard,
  syft: standard,
  trivy: standard,

  // Dev tools
  'ast-grep': completions,
  aube: standard,
  chezmoi: standard,
  crush: standard,
  cue: standard,
  dagger: standard,
  doggo: completions,
  dyff: standard,
  entire: standard,
  ghorg: standard,
  gitleaks: standard,
  glow: standard,
  'golangci-lint': standard,
  goreleaser: standard,
  grafanactl: {
    ...standardCommands('grafanactl'),
    aliases: ['aqua:grafana/grafanactl'],
    completionName: 'grafanactl',
  },
  hishtory: standard,
  'asdf-hishtory': {
    ...standardCommands('hishtory'),
    completionName: 'hishtory',
  },
  hugo: standard,
  tombi: standard,
  jules: standard,
  lazygit: standard,
  lefthook: standard,
  'mermaid-ascii': standard,
  oc: standard,
  // opencode (yargs) ignores its argument and picks the script from $SHELL; yargs has no fish
  // script.
  opencode: {
    zsh: 'env SHELL=zsh opencode completion',
    bash: 'env SHELL=bash opencode completion',
  },
  pulumi: standard,
  rumdl: completions,
  step: standard,
  xh: generateComplete,
  yq: standard,
  whosthere: {
    ...standardCommands('whosthere'),
    aliases: ['github:ramonvermeulen/whosthere'],
    completionName: 'whosthere',
  },

  // Explicit or partial shell support
  'mise-completions-sync': {
    ...standardCommands('misecompsync'),
    aliases: ['github:alltuner/mise-completions-sync'],
    completionName: 'misecompsync',
  },
  // bun picks the script from $SHELL, so pin it per shell.
  bun: {
    zsh: 'env SHELL=zsh bun completions',
    bash: 'env SHELL=bash bun completions',
    fish: 'env SHELL=fish bun completions',
  },
  // npm's script is sourced and picks a branch for whichever completion system is loaded; zsh gets
  // the function from its `compdef` branch.
  npm: {
    completionName: 'npm',
    shells: ['zsh', 'bash'],
    handler: async (tool, shell) => {
      const completion = await runMiseCommand(tool, ['npm', 'completion']);
      return completion && shell === 'zsh'
        ? compdefFunction(completion, '_npm_completion', 'npm')
        : completion;
    },
  },
  pnpm: (tool: MiseToolInfo) => ({
    zsh: `${tool.name} completion zsh`,
    bash: `${tool.name} completion bash`,
  }),
  kubectx: {
    zsh: 'kubectx completion zsh',
    bash: 'kubectx completion bash',
  },
  sops: {
    zsh: 'sops completion zsh',
    bash: 'sops completion bash',
  },
  oci: {
    zsh: 'env _OCI_COMPLETE=zsh_source oci',
    bash: 'env _OCI_COMPLETE=bash_source oci',
    fish: 'env _OCI_COMPLETE=fish_source oci',
  },
  saml2aws: {
    zsh: 'saml2aws --completion-script-zsh',
    bash: 'saml2aws --completion-script-bash',
  },
  // rustup has no fish completions for cargo.
  cargo: {
    providedBy: 'rust',
    zsh: 'rustup completions zsh cargo',
    bash: 'rustup completions bash cargo',
  },
  pipx: {
    ...argcomplete('pipx'),
  },
  node: { bash: 'node --completion-bash' },
  sheldon: {
    zsh: 'sheldon completions --shell zsh',
    bash: 'sheldon completions --shell bash',
    fish: 'sheldon completions --shell fish',
  },
  gt: {
    aliases: [
      'github:withgraphite/homebrew-tap',
    ],
    completionName: 'gt',
    zsh: 'gt completion',
    bash: 'gt completion',
    fish: 'gt fish',
  },
  'github:git-town/git-town': {
    completionName: 'git-town',
    zsh: 'git-town completions zsh',
    bash: 'git-town completions bash',
    fish: 'git-town completions fish',
  },
  'github:abhinav/git-spice': {
    completionName: 'git-spice',
    shells: ['zsh', 'bash', 'fish'],
    handler: async (tool, shell) => {
      const completion = await runMiseCommand(tool, [
        'git-spice',
        'shell',
        'completion',
        shell,
      ]);
      if (!completion || shell !== 'zsh') {
        return completion;
      }

      // The zsh generator emits an rc-file registration, not an fpath function.
      const wrapped = completion.replace(
        /^complete (-C .+) git-spice$/m,
        '_bash_complete $1',
      );
      return wrapped === completion ? null : `#compdef git-spice\n${wrapped}`;
    },
  },
  fnox: {
    ...standardCommands('fnox'),
    requires: 'usage',
  },
  hk: {
    ...standardCommands('hk'),
    requires: 'usage',
  },
  pitchfork: {
    ...standardCommands('pitchfork'),
    requires: 'usage',
  },
  codex: standard,
  caddy: standard,
  'github:microsoft/apm': {
    completionName: 'apm',
    zsh: 'env _APM_COMPLETE=zsh_source apm',
    bash: 'env _APM_COMPLETE=bash_source apm',
    fish: 'env _APM_COMPLETE=fish_source apm',
  },
  'github:KarnerTh/mermerd': {
    ...standardCommands('mermerd'),
    completionName: 'mermerd',
  },
  'npm:neon': {
    completionName: 'neon',
    shells: ['zsh'],
    handler: async (tool) => {
      const completion = await runMiseCommand(tool, ['neon', 'completion']);
      return completion?.replaceAll('neonctl', 'neon') ?? null;
    },
  },
  flux2: {
    ...standardCommands('flux'),
    completionName: 'flux',
  },
  fx: {
    zsh: 'fx --comp zsh',
    bash: 'fx --comp bash',
    fish: 'fx --comp fish',
  },
  // pkl's zsh script runs compinit and registers through bashcompinit, so zsh never loads it from
  // fpath.
  pkl: {
    bash: 'pkl shell-completion bash',
    fish: 'pkl shell-completion fish',
  },
  television: {
    completionName: 'tv',
    zsh: 'tv init zsh',
    bash: 'tv init bash',
    fish: 'tv init fish',
  },
  // Dynamic completions: the script calls back into `jj` on Tab, so it also completes revisions,
  // bookmarks, and other repo state. Selected through an env var, not a subcommand.
  jj: {
    zsh: 'env COMPLETE=zsh jj',
    bash: 'env COMPLETE=bash jj',
    fish: 'env COMPLETE=fish jj',
  },
  // Not in mise's registry; installs as `forgejo:forgejo-contrib/forgejo-cli` (prebuilt, Linux
  // only), `github:forgejo-contrib/forgejo-cli`, or `cargo:forgejo-cli`. The binary is `fj`.
  'forgejo-cli': {
    ...standardCommands('fj'),
    aliases: [
      'forgejo:forgejo-contrib/forgejo-cli',
      'github:forgejo-contrib/forgejo-cli',
      'cargo:forgejo-cli',
    ],
    completionName: 'fj',
  },
  // trash-cli (installed as `pipx:trash-cli`) provides several commands, each with its own
  // completion. Only zsh and bash are supported, and only when installed with its completion
  // extra: `pipx:trash-cli[extras=completion]`.
  trash: trashCommand('trash'),
  'trash-empty': trashCommand('trash-empty'),
  'trash-list': trashCommand('trash-list'),
  'trash-put': trashCommand('trash-put'),
  'trash-restore': trashCommand('trash-restore'),
  openspec: {
    aliases: ['npm:@fission-ai/openspec'],
    completionName: 'openspec',
    zsh: 'openspec completion generate zsh',
    bash: 'openspec completion generate bash',
    fish: 'openspec completion generate fish',
  },
  prek: {
    zsh: 'prek util generate-shell-completion zsh',
    bash: 'prek util generate-shell-completion bash',
    fish: 'prek util generate-shell-completion fish',
  },
  task: {
    zsh: 'task --completion zsh',
    bash: 'task --completion bash',
    fish: 'task --completion fish',
  },
  bat: {
    zsh: 'bat --completion zsh',
    bash: 'bat --completion bash',
    fish: 'bat --completion fish',
  },
  fd: {
    zsh: 'fd --gen-completions zsh',
    bash: 'fd --gen-completions bash',
    fish: 'fd --gen-completions fish',
  },
  delta: {
    zsh: 'delta --generate-completion zsh',
    bash: 'delta --generate-completion bash',
    fish: 'delta --generate-completion fish',
  },
  zellij: {
    zsh: 'zellij setup --generate-completion zsh',
    bash: 'zellij setup --generate-completion bash',
    fish: 'zellij setup --generate-completion fish',
  },
  restic: {
    zsh: 'restic generate --zsh-completion -',
    bash: 'restic generate --bash-completion -',
    fish: 'restic generate --fish-completion -',
  },
  rclone: {
    zsh: 'rclone completion zsh -',
    bash: 'rclone completion bash -',
    fish: 'rclone completion fish -',
  },
  // scw's zsh script is sourced: it runs compinit, then registers `_scw` with compdef.
  'scaleway-cli': {
    completionName: 'scw',
    shells: ['zsh', 'bash', 'fish'],
    handler: async (tool, shell) => {
      const completion = await runMiseCommand(tool, [
        'scw',
        'autocomplete',
        'script',
        `shell=${shell}`,
      ]);
      return completion && shell === 'zsh'
        ? compdefFunction(completion, '_scw', 'scw')
        : completion;
    },
  },
  rg: {
    aliases: ['ripgrep'],
    completionName: 'rg',
    zsh: 'rg --generate complete-zsh',
    bash: 'rg --generate complete-bash',
    fish: 'rg --generate complete-fish',
  },
  'tree-sitter': {
    zsh: 'tree-sitter complete --shell zsh',
    bash: 'tree-sitter complete --shell bash',
    fish: 'tree-sitter complete --shell fish',
  },
  // Keyed by registry name, not binary: mise's bare `cf` is the Cloud Foundry CLI, which has no
  // `complete` command.
  'cloudflare-cf': {
    completionName: 'cf',
    zsh: 'cf complete zsh',
    bash: 'cf complete bash',
    fish: 'cf complete fish',
  },
  nix: {
    zsh: 'nix --extra-experimental-features nix-command completion zsh',
    bash: 'nix --extra-experimental-features nix-command completion bash',
    fish: 'nix --extra-experimental-features nix-command completion fish',
  },

  // External tools
  qsv: {
    source: 'http',
    handler: async (tool, shell) =>
      await fetchHttpCompletion(
        githubRawUrls('dathere/qsv', tool.version, QSV_COMPLETION_PATHS),
        shell,
      ),
  },

  hyperfine: bundled({
    zsh: '**/autocomplete/_hyperfine',
    bash: '**/autocomplete/hyperfine.bash',
    fish: '**/autocomplete/hyperfine.fish',
  }),
  killport: bundled({
    zsh: '**/completions/_killport',
    bash: '**/completions/killport.bash',
    fish: '**/completions/killport.fish',
  }),

  // tlrc installs `tldr`. Its release archive (aqua) ships the completion files, but a `cargo:tlrc`
  // build has none, so those are fetched from the matching tag instead.
  tlrc: {
    source: 'http',
    completionName: 'tldr',
    handler: async (tool, shell) =>
      await findBundledCompletion(tool.install_path, {
        zsh: '**/_tldr',
        bash: '**/tldr.bash',
        fish: '**/tldr.fish',
      }, shell) ??
        await fetchHttpCompletion(
          githubRawUrls('tldr-pages/tlrc', `v${tool.version}`, {
            zsh: 'completions/_tldr',
            bash: 'completions/tldr.bash',
            fish: 'completions/tldr.fish',
          }),
          shell,
        ),
  },

  yazi: bundled({
    zsh: '**/completions/_yazi',
    bash: '**/completions/yazi.bash',
    fish: '**/completions/yazi.fish',
  }),
  ya: bundled({
    zsh: '**/completions/_ya',
    bash: '**/completions/ya.bash',
    fish: '**/completions/ya.fish',
  }, { providedBy: 'yazi' }),
  zoxide: bundled({
    zsh: '**/completions/_zoxide',
    bash: '**/completions/zoxide.bash',
    fish: '**/completions/zoxide.fish',
  }),
  // Not in mise's registry; installs as `github:afadesigns/zshellcheck`. No fish completion.
  zshellcheck: bundled(
    {
      zsh: '**/completions/zsh/_zshellcheck',
      bash: '**/completions/bash/zshellcheck-completion.bash',
    },
    { aliases: ['github:afadesigns/zshellcheck'], completionName: 'zshellcheck' },
  ),
};
