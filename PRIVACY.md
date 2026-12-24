# Privacy

TabsForTabs makes no network requests. It has no server, no account, no analytics and no ads. Nothing it knows leaves your browser unless you export it yourself or send feedback.

## What it reads

The address and title of your open tabs, to decide which group each one belongs in. It doesn't read what is on the pages.

## What it saves in your browser

- **Your settings:** the groups you chose, renamed or switched off, and whether repeat sites get a group.
- **Sites you taught it.** Usually only the site, like `nytimes.com`. On sites that hold many topics it also keeps the start of the path, like a GitHub repository, a subreddit or the id of one document. For files on your computer it keeps the folder's path.
- **Your last 10 changes, for undo:** a short description such as "Moved nytimes.com to Reading", the time, your settings before the change, and which tabs were in which group, with the group's name and color. Tabs are kept as numbers, without addresses or titles, except the site of any tab you had taken out of a group.
- **Until the browser closes:** the same numbers for all open tabs and groups, and the groups' names, to notice when you drag a tab or rename a group.
- **The order of your open tabs:** the numbers of your tabs, groups and windows, and a random number for this run of the browser. After an update, Undo uses them to check that your tabs are still the same ones. No names, titles or addresses.
- **Tabs you took out of a group:** the site each one was on, so it stays out. This is cleared when the tab closes or moves on, and when the browser starts. A copy stays in the undo history until newer changes push it out.
- **Small notes for itself:** which built-in groups it has opened, and whether the browser refused to make groups.

A group named after a page or a site carries that name. All of this is in the extension's local storage. It isn't synced.

## How it is used

Only to sort your tabs, remember your choices and undo changes. It is never sold, shared or used for ads. TabsForTabs's use of information received from Google APIs will adhere to the Chrome Web Store User Data Policy, including the Limited Use requirements.

## Private windows

It only runs in private windows if you allow it in the browser's extension settings. There it sorts tabs by the rules you already have. Nothing about a private tab or group is saved: not its site, not its group's name, not a step to undo, and nothing in an export file.

## The export file

Export saves a file with your settings and the sites you taught it, including the partial paths described above. It also lists the groups you chose, renamed or switched off, and a group can be named after a site or a page. It doesn't contain your undo history or your open tabs. The file goes to your downloads, and only you decide who gets it.

## Feedback

"Send feedback" and "Ask for support" open a new issue on GitHub with the browser's name and version, the TabsForTabs version and your operating system filled in. Sites, tab titles and groups are never filled in. GitHub receives those details when the page opens, because they are part of its address. Nothing is posted until you submit the form, which is public and needs a GitHub account. GitHub's own privacy policy applies there.

## Erasing it

Remove the extension and the browser deletes everything it saved. "Start over" in Advanced settings clears your settings and the sites you taught it, but it can be undone, so a copy stays in the undo history until 10 newer changes push it out. "Forget" next to a site works the same way. Files you exported are yours to delete.
