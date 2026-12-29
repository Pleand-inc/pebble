# package

## Purpose

The build writes pebble as a folder that Chrome loads as an extension.

## Requirements

### Requirement: The build writes a folder that Chrome loads

`pnpm run build` SHALL write a folder `dist` that Chrome loads as an unpacked extension of the name `pebble`, with nothing in it that an earlier build left.

#### Scenario: The built folder in a browser

- **WHEN** the folder of the build holds a file that an earlier build left, pebble is built into it, and a Chrome loads it
- **THEN** the Chrome lists an extension `pebble` that is enabled, and the file is gone

### Requirement: A build that fails leaves the folder as it was

When a script of the extension cannot be built, the build SHALL end with an error that names what is wrong, and the folder SHALL hold what it held before.

#### Scenario: An import that is not there

- **WHEN** a script of the extension imports a module that is not there, and the build runs over an earlier one
- **THEN** the build ends with an error that names the module, and the folder holds the files of the earlier build with their contents

#### Scenario: A script with a fault of syntax

- **WHEN** a script of the extension holds a fault of syntax, and the build runs over an earlier one
- **THEN** the build ends with an error that names the file, and the folder holds the files of the earlier build with their contents

### Requirement: pebble asks for no access to a site when it is installed

The manifest SHALL ask for the permissions `activeTab`, `scripting`, `sidePanel` and `storage` alone. It SHALL name as optional the hosts that the address of a server can be of, which are those of `https`, and `localhost` and `127.0.0.1` of `http`, and no other optional permission. It SHALL name no host that is granted at the install, no file that a page may load and no script that runs without a press of the action.

#### Scenario: The manifest of the built folder

- **WHEN** the manifest of the built folder is read
- **THEN** its permissions are those four and its optional hosts those three, and beside them it holds only its version of the format, the name, the version, the key, the description, the oldest Chrome, the title of the action, the page of the options and the service worker

### Requirement: The extension has one id

The extension SHALL have the id `ghokpeoahgbjhdfhkehgmcejhlfcobbi` on every machine on which the built folder is loaded.

#### Scenario: The id of the loaded extension

- **WHEN** a Chrome loads the built folder from a temporary folder
- **THEN** the extension has that id
