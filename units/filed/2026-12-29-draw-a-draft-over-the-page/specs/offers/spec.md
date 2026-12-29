## MODIFIED Requirements

### Requirement: A change that is seen elsewhere is told as such

After the answer `changed` with `see` and without a draft the tooltip and the chat SHALL say `바꿨어요. 새 탭에서 보기를 누르면 보여요` without the button `새로고침`, also when the page is loaded again and when the tab shows another page.

#### Scenario: The page is loaded again after a change of a copy

- **WHEN** the server answers `changed` with `see` to words of the tooltip, the chat is open, and the person loads the page again and then opens another page of the site
- **THEN** the tooltip says that sentence with the button `보내기`, and the chat says it without `새로고침` at first, after the load and on the other page

#### Scenario: A change of a copy that ends beside another page

- **WHEN** the server works on words of the tooltip, the person opens another page of the site, the server answers `changed` with `see`, and the person turns pebble on there and picks a part
- **THEN** the tooltip says that sentence with the button `보내기`
