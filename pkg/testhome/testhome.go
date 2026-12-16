// Package testhome points the user's home directory at a test directory.
//
// os.UserHomeDir reads $HOME on Unix and %USERPROFILE% on Windows, so a test
// that fakes only HOME still writes to the real home on Windows. These helpers
// set both, which changes nothing on Unix and isolates the test on Windows.
package testhome

import (
	"os"
	"testing"
)

// Set makes os.UserHomeDir return dir until the test ends. An empty dir makes
// os.UserHomeDir fail, as an unset home does.
func Set(tb testing.TB, dir string) {
	tb.Helper()
	tb.Setenv("HOME", dir)
	tb.Setenv("USERPROFILE", dir)
}

// Unset removes the home variables until the test ends, so os.UserHomeDir
// fails.
func Unset(tb testing.TB) {
	tb.Helper()
	for _, key := range []string{"HOME", "USERPROFILE"} {
		tb.Setenv(key, "") // registers the restore; the next line is the real unset
		if err := os.Unsetenv(key); err != nil {
			tb.Fatal(err)
		}
	}
}

// Env returns the environment entries that give a child process dir as its
// home. Append them after os.Environ(); a later entry wins.
func Env(dir string) []string {
	return []string{"HOME=" + dir, "USERPROFILE=" + dir}
}
