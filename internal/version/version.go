package version

import (
	"runtime"
	"runtime/debug"
)

var (
	Release = "dev"
	Commit  = ""
	Date    = ""
)

type Info struct {
	Version string `json:"version"`
	Commit  string `json:"commit,omitempty"`
	Date    string `json:"build_date,omitempty"`
	Go      string `json:"go_version"`
	OS      string `json:"os"`
	Arch    string `json:"arch"`
}

func Current() Info {
	info := Info{Release, Commit, Date, runtime.Version(), runtime.GOOS, runtime.GOARCH}
	if build, ok := debug.ReadBuildInfo(); ok && info.Commit == "" {
		for _, setting := range build.Settings {
			if setting.Key == "vcs.revision" {
				info.Commit = setting.Value
			}
		}
	}
	return info
}
