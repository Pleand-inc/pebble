# package

## ADDED Requirements

### Requirement: The extension has one id

The extension SHALL have the id `ghokpeoahgbjhdfhkehgmcejhlfcobbi` on every machine on which the built folder is loaded.

#### Scenario: The id of the loaded extension

- **WHEN** a Chrome loads the built folder from a temporary folder
- **THEN** the extension has that id

## RENAMED Requirements

- FROM: `### Requirement: pebble asks for no access to a site`
- TO: `### Requirement: pebble asks for no access to a site when it is installed`

## MODIFIED Requirements

### Requirement: pebble asks for no access to a site when it is installed

The manifest SHALL ask for the permissions `activeTab`, `scripting` and `storage` alone. It SHALL name as optional the hosts that the address of a server can be of, which are those of `https`, and `localhost` and `127.0.0.1` of `http`, and no other optional permission. It SHALL name no host that is granted at the install, no file that a page may load and no script that runs without a press of the action.

#### Scenario: The manifest of the built folder

- **WHEN** the manifest of the built folder is read
- **THEN** its permissions are those three and its optional hosts those three, and beside them it holds only its version of the format, the name, the version, the key, the description, the oldest Chrome, the title of the action, the page of the options and the service worker
