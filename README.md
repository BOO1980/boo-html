# boo-html

A personal HTML learning site with notes, practice projects, and an activity tracker.

## Run the website locally

### VS Code Live Server

1. Open the `boo-html` folder in VS Code.
2. Install the **Live Server** extension by Ritwick Dey if it isn’t already installed.
3. Right-click the root `index.html` and choose **Open with Live Server**. VS Code opens the site in your browser, usually at <http://127.0.0.1:5500/>.

Use the address Live Server opens. The links below use port 8000 for the Python option. To stop Live Server, open the VS Code Command Palette and run **Live Server: Stop Live Server**.

### Python 3

With Python 3 installed, open PowerShell in the `boo-html` folder that contains `index.html` and run the following command.

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

If your Windows installation uses the Python launcher, replace `python` with `py -3`. On macOS or Linux, use `python3`.

Keep the terminal open and visit [the homepage](http://127.0.0.1:8000/). Refresh the browser after saving changes. Press **Ctrl+C** in the terminal to stop the server.

The local server lets site search load the files it needs. If port 8000 is busy, use 8001 in both the command and the browser address.

## Site sections

- [HTML notes](http://127.0.0.1:8000/html-notes/)
- [freeCodeCamp projects](http://127.0.0.1:8000/html-work/freecodecamp/)
- [W3Schools practice](http://127.0.0.1:8000/html-work/w3-schools/)
- [Learning tracker](http://127.0.0.1:8000/tracker/tracking.html)

## Add a freeCodeCamp exercise

1. Create a folder under `html-work/freecodecamp/` and save your own exercise code as `index.html`. Keep any CSS, JavaScript, and local images for that exercise in the same folder.
2. Add a link to the folder in `html-work/freecodecamp/index.html` so you can open it from the exercise list.
3. To track the project, open the learning tracker and use **Add activity** with the project link.
4. Open the exercise through your local server and check that the page and its assets load.

## Resources

- [MDN HTML basics](https://developer.mozilla.org/en-US/docs/Learn/Getting_started_with_the_web/HTML_basics)
- [Word to HTML](https://wordtohtml.net/)
