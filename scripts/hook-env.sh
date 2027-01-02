# Sourced by the git hooks (rc in lefthook.yml). Git apps and editors don't load direnv, so
# without this node is missing there, or an older one from the system is used.
if [ -z "${IN_NIX_SHELL:-}" ]; then
	PATH="$PATH:/run/current-system/sw/bin:/nix/var/nix/profiles/default/bin"
	# shellcheck disable=SC2016 # the inner shell expands it
	if command -v nix >/dev/null 2>&1 && nix_path=$(nix develop -c sh -c 'printf %s "$PATH"' 2>/dev/null); then
		PATH=$nix_path
	fi
	export PATH
fi
