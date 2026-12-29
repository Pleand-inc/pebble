## RENAMED Requirements

- FROM: `### Requirement: pebble has access to the origin of its server alone`
- TO: `### Requirement: pebble has access to its server and to the pages that the person allowed`

## MODIFIED Requirements

### Requirement: pebble has access to its server and to the pages that the person allowed

At the press of `연결`, pebble SHALL ask Chrome for the access to the origin of the address, with its port, and for nothing else. It SHALL keep the access to the address of a page that the person allowed as long as that server stays. When another server is connected, it SHALL give back each access but that to the new server. An access that Chrome does not take back, as one that a manifest holds, SHALL keep the person neither from connecting a server nor from clearing it.

#### Scenario: The access of a server that is changed

- **WHEN** the person connects a server, and then another one
- **THEN** pebble has the access to the first origin alone after the first press, and to the second alone after the second

#### Scenario: The access to a page and another server

- **WHEN** the person allowed the access to the address of a page, connects the same server again, and then another one
- **THEN** pebble has the access to the page after the first press, and to the new server alone after the second, and asks for that of the page again when it is turned on there

#### Scenario: The person refuses the access

- **WHEN** a server is connected, the person connects another one, and refuses the access that Chrome asks about
- **THEN** the options say `접근을 허용하지 않아서 연결하지 못했어요`, and the server and the access are those of before

#### Scenario: A manifest that holds the host of the server

- **WHEN** pebble is loaded with a manifest that holds the host of the server without a port, and the person connects the server, sends words, presses `연결 해제` and sends words again
- **THEN** the options say that the server is connected, the first words arrive with the cookie of the person and the origin of the extension and are answered, the options say that the connection was ended, and the second words go nowhere

### Requirement: The options say what goes to the server

The options SHALL say, over the field, that turning pebble on takes the address of the page to this server, and that sending takes the picked part, the written words and what the page shows, in the name of the account that is signed in there.

#### Scenario: The options before and after a server is connected

- **WHEN** the person opens the options for the first time, and then connects a server
- **THEN** the sentence `pebble을 켜면 페이지 주소가 이 서버로 가요. 보내기를 누르면 고른 부분과 적은 내용, 화면에 있는 글과 모양도 가요. 이 서버에 로그인한 계정으로 보내요` stands over the field both times
