/**
 * Curated starter library for PlayToCourse.
 *
 * Every course is built from a real, public YouTube video. Lesson boundaries
 * follow the creator's own chapters/sections; notes and quiz questions were
 * written for PlayToCourse to summarise what is taught in those segments.
 */

export type SeedQuizQuestion = {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  /** Absolute second in the YouTube video where the answer is explained. */
  timestampSeconds: number;
};

export type SeedLesson = {
  title: string;
  summary: string;
  startSeconds: number;
  endSeconds: number;
  keyPoints: string[];
  keyTerms?: { term: string; definition: string }[];
  quiz: SeedQuizQuestion[];
};

export type SeedModule = {
  title: string;
  /** Indexes into the course's flat `lessons` array. */
  lessonIndexes: number[];
};

export type SeedPlacementQuestion = {
  /** Index into the course's flat `lessons` array. */
  lessonIndex: number;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type SeedCourse = {
  youtubeId: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  channelTitle: string;
  durationSeconds: number;
  featured: boolean;
  modules: SeedModule[];
  lessons: SeedLesson[];
  placement: SeedPlacementQuestion[];
};

export function clock(stamp: string): number {
  const parts = stamp.split(":").map(Number);
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  throw new Error(`Invalid timestamp: ${stamp}`);
}

/* ───────────────────────────── Python ───────────────────────────── */

const PYTHON_START = clock("0:00");
const PYTHON_BREAKS = [
  clock("1:03:10"),
  clock("2:07:17"),
  clock("3:00:18"),
  clock("3:28:13"),
  clock("3:43:56"),
  clock("4:08:28"),
  clock("4:26:52"),
];

const python: SeedCourse = {
  youtubeId: "rfscVS0vtbw",
  slug: "python-for-beginners",
  title: "Python for Beginners: The Full Course",
  subtitle: "Write real Python programs, from your first print() to classes and files.",
  description:
    "Mike Dane's classic beginner course, reshaped into seven finishable lessons. You will set up Python, build small programs in every lesson, and finish with dictionaries, files, classes and a working multiple-choice quiz.",
  category: "Python",
  level: "Beginner",
  channelTitle: "freeCodeCamp.org",
  durationSeconds: 16012,
  featured: true,
  modules: [
    { title: "Getting started with Python", lessonIndexes: [0, 1] },
    { title: "Collections, loops & errors", lessonIndexes: [2, 3, 4] },
    { title: "Objects & real programs", lessonIndexes: [5, 6] },
  ],
  lessons: [
    {
      title: "Setup, Hello World & Variables",
      summary:
        "Install Python and PyCharm, print your first line, draw shapes with strings, store values in variables, and build a calculator and a Mad Libs game.",
      startSeconds: PYTHON_START,
      endSeconds: PYTHON_BREAKS[0],
      keyPoints: [
        "print() writes text to the console and strings are written inside quotes.",
        "Variables store values; Python has strings, numbers (int and float) and booleans.",
        "input() always hands back a string, so convert with int() or float() before doing maths.",
        "str() converts numbers back to text when you join them to a message.",
      ],
      keyTerms: [
        { term: "Variable", definition: "A named container that holds a value your program can reuse." },
        { term: "input()", definition: "A built-in function that reads a line of text typed by the user." },
        { term: "Type conversion", definition: "Changing a value from one type to another, such as int(\"5\") or str(7)." },
      ],
      quiz: [
        {
          prompt: "Which function sends text to the console?",
          options: ["print()", "input()", "len()", "open()"],
          correctIndex: 0,
          explanation: "print() displays output. input() does the opposite: it waits for the user to type something.",
          timestampSeconds: 405,
        },
        {
          prompt: "A user types their age at input(). What must you do before adding 5 to it?",
          options: [
            "Nothing — input() always returns a number",
            "Convert it with int(), because input() returns a string",
            "Wrap it in print()",
            "Convert it with str()",
          ],
          correctIndex: 1,
          explanation: "input() always returns a string such as \"14\". int() turns it into a number so arithmetic works.",
          timestampSeconds: 2926,
        },
      ],
    },
    {
      title: "Lists, Functions & Conditionals",
      summary:
        "Work with lists and tuples, package reusable logic into functions that return values, and make decisions with if statements while building a better calculator.",
      startSeconds: PYTHON_BREAKS[0],
      endSeconds: PYTHON_BREAKS[1],
      keyPoints: [
        "Lists are ordered and mutable; index from 0 and use negative indexes to count from the end.",
        "append(), insert(), remove(), pop(), len() and index() are everyday list operations.",
        "Tuples are like lists but immutable — create once, read forever.",
        "def defines a function; return sends a value back and exits the function immediately.",
        "if / elif / else compares values with ==, !=, >, <, >= and <=.",
      ],
      keyTerms: [
        { term: "List", definition: "An ordered, changeable collection written with square brackets." },
        { term: "Tuple", definition: "An ordered, unchangeable collection written with parentheses." },
        { term: "return", definition: "A statement that hands a value back to the code that called the function." },
      ],
      quiz: [
        {
          prompt: "Which statement about tuples is true?",
          options: [
            "Tuples can be changed after creation",
            "Tuples are immutable, while lists are mutable",
            "Tuples cannot hold strings",
            "Tuples start counting at index 1",
          ],
          correctIndex: 1,
          explanation: "Once a tuple is created it cannot be modified. Lists support operations like append() and pop(); tuples do not.",
          timestampSeconds: 4767,
        },
        {
          prompt: "What does a function return if it has no return statement?",
          options: ["0", "An empty string", "None", "A syntax error"],
          correctIndex: 2,
          explanation: "Python functions implicitly return None when no return statement is executed.",
          timestampSeconds: 5711,
        },
      ],
    },
    {
      title: "Dictionaries, Loops & 2D Lists",
      summary:
        "Store key-value pairs in dictionaries, repeat work with while and for loops, combine loops with nested lists, and build a guessing game and a translator.",
      startSeconds: PYTHON_BREAKS[1],
      endSeconds: PYTHON_BREAKS[2],
      keyPoints: [
        "Dictionaries map unique keys to values and are read with dict[\"key\"]; .get() supplies a fallback.",
        "A KeyError happens when you ask for a key that does not exist with square brackets.",
        "while loops repeat while a condition is true; for loops walk through a collection or range().",
        "Nested loops let you touch every item in a 2D list using grid[row][column].",
      ],
      keyTerms: [
        { term: "Dictionary", definition: "A collection of key-value pairs, ideal for labelled data." },
        { term: "KeyError", definition: "The error raised when a dictionary lookup uses a key that is missing." },
        { term: "range()", definition: "A built-in that produces a sequence of numbers, commonly used with for loops." },
      ],
      quiz: [
        {
          prompt: "Which dictionary call returns a fallback value instead of crashing when a key is missing?",
          options: ["dict.fetch(\"key\", fallback)", "dict.get(\"key\", fallback)", "dict.find(\"key\")", "dict[\"missing\"]"],
          correctIndex: 1,
          explanation: "get() returns the value for the key, or the fallback (None by default) when the key is absent.",
          timestampSeconds: 7800,
        },
        {
          prompt: "What values does range(3, 6) produce inside a for loop?",
          options: ["0, 1, 2", "3, 4, 5", "3, 4, 5, 6", "1, 2, 3"],
          correctIndex: 1,
          explanation: "range(start, stop) includes the start and stops just before the end value, so 3, 4, 5.",
          timestampSeconds: 9284,
        },
      ],
    },
    {
      title: "Comments, Errors & File Handling",
      summary:
        "Annotate code with comments, stop crashes with try/except, and read from and write to files so your programs can keep data between runs.",
      startSeconds: PYTHON_BREAKS[2],
      endSeconds: PYTHON_BREAKS[3],
      keyPoints: [
        "Comments start with # and are ignored by Python; they explain the why, not the obvious.",
        "Put risky lines in try and handle failures in except instead of letting the program crash.",
        "open(\"file.txt\", \"r\") reads, \"w\" overwrites, \"a\" appends, and \"r+\" reads and writes.",
        "Always close files with .close() once you are done so changes are flushed.",
      ],
      keyTerms: [
        { term: "Exception", definition: "An error detected while a program runs, such as a missing file or bad conversion." },
        { term: "try / except", definition: "A block that runs code and catches chosen errors so the program can recover." },
        { term: "File mode", definition: "The letter passed to open() that decides whether you read, write or append." },
      ],
      quiz: [
        {
          prompt: "Which mode adds new text to the end of an existing file without erasing it?",
          options: ["\"r\"", "\"w\"", "\"a\"", "\"x\""],
          correctIndex: 2,
          explanation: "\"a\" opens the file for appending. \"w\" would overwrite the existing contents.",
          timestampSeconds: 12116,
        },
        {
          prompt: "What is the purpose of try/except?",
          options: [
            "Repeat code until it stops failing",
            "Handle an error without crashing the whole program",
            "Make code run faster",
            "Turn code into a comment",
          ],
          correctIndex: 1,
          explanation: "try/except catches selected errors so the program can respond gracefully instead of terminating.",
          timestampSeconds: 11097,
        },
      ],
    },
    {
      title: "Modules & Pip",
      summary:
        "Reuse code across files with modules, browse Python's built-in modules, and install third-party packages with pip.",
      startSeconds: PYTHON_BREAKS[3],
      endSeconds: PYTHON_BREAKS[4],
      keyPoints: [
        "A module is simply a Python file; import brings its functions and values into your script.",
        "from module import thing pulls in one specific name so you can use it directly.",
        "pip install package-name downloads and installs third-party packages from PyPI.",
        "The standard library already ships useful modules such as random, math and datetime.",
      ],
      keyTerms: [
        { term: "Module", definition: "A reusable Python file that other files can import." },
        { term: "pip", definition: "Python's package installer, used to add third-party libraries." },
        { term: "Standard library", definition: "Modules bundled with Python that need no installation." },
      ],
      quiz: [
        {
          prompt: "What is pip used for?",
          options: [
            "Installing third-party Python packages",
            "Compiling Python into machine code",
            "Deleting unused variables",
            "Formatting print statements",
          ],
          correctIndex: 0,
          explanation: "pip installs packages from the Python Package Index so you can import and use them.",
          timestampSeconds: 12560,
        },
        {
          prompt: "Which keyword lets a file use code defined in another file?",
          options: ["export", "import", "include", "using"],
          correctIndex: 1,
          explanation: "import loads a module so its functions, classes and variables become available in your file.",
          timestampSeconds: 13000,
        },
      ],
    },
    {
      title: "Classes, Objects & A Multiple-Choice Quiz",
      summary:
        "Model real things with classes and objects, then combine classes, lists, loops and input to build a working multiple-choice quiz program.",
      startSeconds: PYTHON_BREAKS[4],
      endSeconds: PYTHON_BREAKS[5],
      keyPoints: [
        "A class is a blueprint; an object is one concrete thing built from that blueprint.",
        "__init__ runs when an object is created and assigns its attributes through self.",
        "self refers to the specific object whose method is currently running.",
        "A quiz program can hold Question objects in a list and loop over them to check answers.",
      ],
      keyTerms: [
        { term: "Class", definition: "A blueprint that bundles data (attributes) and behaviour (methods)." },
        { term: "Object", definition: "An instance of a class with its own attribute values." },
        { term: "self", definition: "The reference a method uses to read and change the current object." },
      ],
      quiz: [
        {
          prompt: "Inside a method, what does self refer to?",
          options: [
            "The class definition itself",
            "The specific object the method was called on",
            "A required string argument",
            "The file the class lives in",
          ],
          correctIndex: 1,
          explanation: "self is the current instance, which is how methods read and update that object's attributes.",
          timestampSeconds: 13556,
        },
        {
          prompt: "Which special method runs automatically when you create a new object?",
          options: ["__start__", "__init__", "__create__", "__new_object__"],
          correctIndex: 1,
          explanation: "__init__ is the initializer. Python calls it with the new object as self right after the object is created.",
          timestampSeconds: 13736,
        },
      ],
    },
    {
      title: "Object Functions, Inheritance & The Interpreter",
      summary:
        "Give classes useful behaviours with methods, share and extend behaviour through inheritance, and use Python's interpreter for quick experiments.",
      startSeconds: PYTHON_BREAKS[5],
      endSeconds: PYTHON_BREAKS[6],
      keyPoints: [
        "Methods are functions defined inside a class; they always receive self as their first parameter.",
        "Inheritance lets one class reuse another's attributes and methods and override what it wants to change.",
        "Write class Child(Parent): to inherit, then define any methods you want to replace.",
        "The Python interpreter runs code line by line for quick tests without creating a file.",
      ],
      keyTerms: [
        { term: "Method", definition: "A function attached to a class that operates on an object." },
        { term: "Inheritance", definition: "Building a new class on top of an existing one so it reuses its behaviour." },
        { term: "Interpreter", definition: "The interactive shell that executes Python statements as you type them." },
      ],
      quiz: [
        {
          prompt: "Which line correctly makes Student inherit from Person?",
          options: [
            "class Student extends Person:",
            "class Student(Person):",
            "class Student inherits Person:",
            "class Student: Person",
          ],
          correctIndex: 1,
          explanation: "Python lists the parent class in parentheses after the new class name.",
          timestampSeconds: 15217,
        },
        {
          prompt: "What is Python's interpreter most useful for?",
          options: [
            "Running Python code line by line without creating a file",
            "Compressing files into archives",
            "Designing website layouts",
            "Installing hardware drivers",
          ],
          correctIndex: 0,
          explanation: "The interpreter lets you type Python statements and see results immediately, which is handy for quick checks.",
          timestampSeconds: 15673,
        },
      ],
    },
  ],
  placement: [
    {
      lessonIndex: 0,
      prompt: "What does input() return in Python?",
      options: ["Always a string", "An integer when digits are typed", "A list of words", "The same type the user typed"],
      correctIndex: 0,
      explanation: "input() always gives you text. Convert with int() or float() when you need a number.",
    },
    {
      lessonIndex: 1,
      prompt: "Which method adds a single item to the end of a list?",
      options: ["push()", "add()", "append()", "insert()"],
      correctIndex: 2,
      explanation: "list.append(item) adds one item to the end. add() is a set method and insert() needs an index.",
    },
    {
      lessonIndex: 2,
      prompt: "How do you safely read \"age\" from a dictionary when the key might be missing?",
      options: ["user.get(\"age\")", "user[\"age\"]", "user.find(\"age\")", "user.value(\"age\")"],
      correctIndex: 0,
      explanation: "get() returns None or a fallback instead of raising KeyError when the key is missing.",
    },
    {
      lessonIndex: 5,
      prompt: "In a class, what is the job of __init__?",
      options: [
        "Deleting objects when they are no longer used",
        "Setting up a new object's attributes when it is created",
        "Converting an object to a string",
        "Copying a class into a new module",
      ],
      correctIndex: 1,
      explanation: "__init__ is the initializer that runs on creation and assigns the object's starting attributes.",
    },
    {
      lessonIndex: 6,
      prompt: "What does inheritance let one class do?",
      options: [
        "Run faster than a normal class",
        "Reuse another class's attributes and methods and extend or override them",
        "Become immutable",
        "Avoid using self",
      ],
      correctIndex: 1,
      explanation: "A child class inherits from a parent and can reuse its code while adding or replacing behaviour.",
    },
  ],
};

/* ───────────────────────────── Git ───────────────────────────── */

const GIT_BREAKS = [clock("7:05"), clock("17:30"), clock("32:42"), clock("56:30"), clock("1:01:50"), clock("1:08:30")];

const git: SeedCourse = {
  youtubeId: "RGOj5yH7evk",
  slug: "git-and-github-for-beginners",
  title: "Git & GitHub for Beginners",
  subtitle: "Version control fundamentals, from your first commit to undoing mistakes.",
  description:
    "Gwen Faraday's friendly crash course, split into six short lessons. You will learn why version control exists, practise the add-commit-push loop, branch with confidence, undo changes safely and contribute to projects through forks.",
  category: "Developer Tools",
  level: "Beginner",
  channelTitle: "freeCodeCamp.org",
  durationSeconds: 4110,
  featured: true,
  modules: [
    { title: "Foundations", lessonIndexes: [0, 1] },
    { title: "The daily workflow", lessonIndexes: [2, 3] },
    { title: "Fixing mistakes & contributing", lessonIndexes: [4, 5] },
  ],
  lessons: [
    {
      title: "What Git Is & Why Version Control Matters",
      summary:
        "Understand the difference between Git and GitHub, why version control beats folders full of copies, and the vocabulary you will use in every lesson.",
      startSeconds: 0,
      endSeconds: GIT_BREAKS[0],
      keyPoints: [
        "Git is a version control system that runs on your computer; GitHub is a website that hosts Git repositories.",
        "A repository is the project folder plus the complete history of changes Git tracks inside it.",
        "A commit is a saved snapshot with a message explaining what changed and why.",
        "Common vocabulary: repository, commit, branch, remote, and staging area.",
      ],
      keyTerms: [
        { term: "Version control", definition: "A system that records changes to files over time so you can review and restore them." },
        { term: "Repository (repo)", definition: "A project tracked by Git, containing its files and full history." },
        { term: "Commit", definition: "A timestamped snapshot of staged changes with an author and message." },
      ],
      quiz: [
        {
          prompt: "Which statement best describes the difference between Git and GitHub?",
          options: [
            "Git is a website and GitHub is a desktop editor",
            "Git is a local version control tool and GitHub hosts Git repositories online",
            "They are two names for the same product",
            "Git only works for Python and GitHub only for JavaScript",
          ],
          correctIndex: 1,
          explanation: "Git tracks history on your machine. GitHub is a hosting platform for Git repositories that adds collaboration features.",
          timestampSeconds: 100,
        },
        {
          prompt: "What does a commit represent?",
          options: [
            "A saved snapshot of staged changes with a message",
            "A backup of your entire hard drive",
            "A request to delete a branch",
            "The first file in a new repository",
          ],
          correctIndex: 0,
          explanation: "Commits are the building blocks of history: each one records what was staged at that moment plus a description.",
          timestampSeconds: 200,
        },
      ],
    },
    {
      title: "GitHub Accounts & Your Local Setup",
      summary:
        "Create a GitHub account, install Git, connect your code editor, and bring a repository onto your computer by cloning it.",
      startSeconds: GIT_BREAKS[0],
      endSeconds: GIT_BREAKS[1],
      keyPoints: [
        "Create a GitHub account first so you have somewhere to push your work.",
        "Install Git for your operating system and confirm it with git --version.",
        "VS Code includes a Source Control panel and can clone repositories directly.",
        "git clone <url> downloads a remote repository and its history to your machine.",
      ],
      keyTerms: [
        { term: "Clone", definition: "Copying a remote repository, including its history, onto your local machine." },
        { term: "Remote", definition: "A named URL of another copy of the repository, usually called origin on GitHub." },
      ],
      quiz: [
        {
          prompt: "Which command checks that Git is installed and prints its version?",
          options: ["git init", "git --version", "git status", "git install"],
          correctIndex: 1,
          explanation: "git --version prints the installed Git version. It is the quickest sanity check after installing.",
          timestampSeconds: 730,
        },
        {
          prompt: "What does git clone do?",
          options: [
            "Creates a brand new empty repository on GitHub",
            "Copies a remote repository and its history to your computer",
            "Deletes your local commits",
            "Renames the current branch",
          ],
          correctIndex: 1,
          explanation: "Cloning makes a local copy of a repository you can edit and later push to.",
          timestampSeconds: 900,
        },
      ],
    },
    {
      title: "Add, Commit, Push: The Core Workflow",
      summary:
        "Practise the loop you will repeat every day: stage changes with git add, snapshot them with git commit, and upload commits with git push using SSH keys.",
      startSeconds: GIT_BREAKS[1],
      endSeconds: GIT_BREAKS[2],
      keyPoints: [
        "git add <file> moves changes from your working directory into the staging area.",
        "git commit -m \"message\" saves everything staged as one new snapshot in history.",
        "git push uploads your local commits to the remote repository, usually origin.",
        "SSH keys let GitHub verify your machine without typing a password on every push.",
        "git status is your map: it shows what is modified, staged or untracked.",
      ],
      keyTerms: [
        { term: "Staging area", definition: "An in-between place holding the changes you want included in the next commit." },
        { term: "Push", definition: "Sending local commits to a remote repository." },
        { term: "SSH key", definition: "A cryptographic key pair used to authenticate with GitHub securely." },
      ],
      quiz: [
        {
          prompt: "Which command stages your changes for the next commit?",
          options: ["git add", "git commit", "git push", "git stage --save"],
          correctIndex: 0,
          explanation: "git add places changes into the staging area. Only staged changes are included when you commit.",
          timestampSeconds: 1125,
        },
        {
          prompt: "What does git push do?",
          options: [
            "Deletes commits from your local repository",
            "Sends your local commits to the remote repository",
            "Saves staged files into a commit",
            "Downloads the latest changes from GitHub",
          ],
          correctIndex: 1,
          explanation: "Pushing publishes the commits you already made locally to the remote, such as origin on GitHub.",
          timestampSeconds: 1260,
        },
      ],
    },
    {
      title: "Branching, Merging & Pull Requests",
      summary:
        "Learn why branches exist, create and switch between them, merge work back together, and understand the difference between a local Git workflow and a GitHub workflow.",
      startSeconds: GIT_BREAKS[2],
      endSeconds: GIT_BREAKS[3],
      keyPoints: [
        "A branch is a movable pointer to a line of commits, letting you work on something without touching main.",
        "Branching keeps unfinished work isolated so the main branch stays stable.",
        "Merging combines the history of one branch into another.",
        "A pull request on GitHub proposes merging a branch and gives teammates room to review it.",
      ],
      keyTerms: [
        { term: "Branch", definition: "An independent line of development that starts from a commit." },
        { term: "Merge", definition: "Joining the changes from one branch into another." },
        { term: "Pull request", definition: "A GitHub request to review and merge changes from one branch into another." },
      ],
      quiz: [
        {
          prompt: "Why would you create a new branch instead of committing straight to main?",
          options: [
            "Branches make the repository smaller",
            "To keep experimental or in-progress work isolated while main stays stable",
            "Branches are required before you can clone a repository",
            "Committing to main is not possible in Git",
          ],
          correctIndex: 1,
          explanation: "Branches let you develop and test changes separately, then merge them only when they are ready.",
          timestampSeconds: 2142,
        },
        {
          prompt: "What is a pull request on GitHub?",
          options: [
            "A command that downloads changes from another branch",
            "A proposal to merge one branch into another, with room for review and discussion",
            "A request to delete a repository",
            "An automatic backup of your SSH keys",
          ],
          correctIndex: 1,
          explanation: "A pull request asks others to review changes on a branch before they are merged into the target branch.",
          timestampSeconds: 2600,
        },
      ],
    },
    {
      title: "Undoing Changes in Git",
      summary:
        "Learn how to recover when something goes wrong by matching the undo command to the layer where the change lives: working directory, staging area or history.",
      startSeconds: GIT_BREAKS[3],
      endSeconds: GIT_BREAKS[4],
      keyPoints: [
        "Unstage a file you added by mistake with git reset (or git restore --staged).",
        "Discard edits in your working copy with git checkout -- <file> (or git restore <file>).",
        "git revert creates a new commit that reverses the changes of an earlier commit.",
        "Before any undo, run git status so you know exactly which layer your change is in.",
      ],
      keyTerms: [
        { term: "Unstage", definition: "Removing a change from the staging area while keeping it in your working files." },
        { term: "git revert", definition: "A safe undo that adds a new commit reversing an earlier one, preserving history." },
      ],
      quiz: [
        {
          prompt: "You ran git add by mistake. Where are those changes now?",
          options: ["Lost forever", "In the staging area, still present in your working files", "Already pushed to GitHub", "Inside a new branch"],
          correctIndex: 1,
          explanation: "Adding only moves changes into the staging area. The edits are still in your working directory.",
          timestampSeconds: 3450,
        },
        {
          prompt: "Which command removes a file from the staging area while keeping your edits?",
          options: ["git reset HEAD <file>", "git push --undo", "git delete <file>", "git commit --remove <file>"],
          correctIndex: 0,
          explanation: "Resetting the file back to HEAD unstages it; modern Git also offers git restore --staged <file>.",
          timestampSeconds: 3570,
        },
      ],
    },
    {
      title: "Forking & Where To Go Next",
      summary:
        "Understand forking, how it differs from cloning, and how forks power contributions to open-source projects you do not own.",
      startSeconds: GIT_BREAKS[4],
      endSeconds: GIT_BREAKS[5],
      keyPoints: [
        "A fork is your own copy of someone else's GitHub repository, created on GitHub.",
        "Cloning copies any repository to your computer; forking copies a repository to your GitHub account.",
        "You work on your fork, push commits to it, and open a pull request to propose changes upstream.",
        "Keep practising: small commits, clear messages and a new branch per feature build strong habits.",
      ],
      keyTerms: [
        { term: "Fork", definition: "A personal copy of another user's repository hosted under your GitHub account." },
        { term: "Upstream", definition: "The original repository that a fork was copied from." },
      ],
      quiz: [
        {
          prompt: "What is the difference between forking and cloning?",
          options: [
            "Forking creates your own GitHub copy of a repository; cloning copies a repository to your computer",
            "Forking copies a repository to your computer; cloning creates a GitHub copy",
            "They are identical operations",
            "Forking only works on private repositories",
          ],
          correctIndex: 0,
          explanation: "A fork lives on GitHub under your account. A clone is a local copy on your machine, whether of a fork or the original.",
          timestampSeconds: 3810,
        },
        {
          prompt: "After committing changes to your fork, how do you usually propose them to the original project?",
          options: ["Email the files", "Open a pull request from your fork to the original repository", "Delete your fork", "Push directly to the original repository's main branch"],
          correctIndex: 1,
          explanation: "A pull request lets the maintainers review and merge your fork's changes on their terms.",
          timestampSeconds: 3970,
        },
      ],
    },
  ],
  placement: [
    {
      lessonIndex: 0,
      prompt: "What is a Git repository?",
      options: [
        "A cloud-only backup service",
        "A project folder plus the full history of tracked changes",
        "A single saved snapshot of a file",
        "A GitHub user account",
      ],
      correctIndex: 1,
      explanation: "A repository is your project together with the complete commit history Git keeps for it.",
    },
    {
      lessonIndex: 2,
      prompt: "Which command stages changes for the next commit?",
      options: ["git add", "git commit", "git push", "git clone"],
      correctIndex: 0,
      explanation: "git add moves changes into the staging area, ready to be committed.",
    },
    {
      lessonIndex: 3,
      prompt: "Why create a new branch for a feature?",
      options: [
        "To make pushes faster",
        "To isolate work in progress so the main branch stays stable",
        "To avoid writing commit messages",
        "Because Git refuses to commit on main",
      ],
      correctIndex: 1,
      explanation: "Branches isolate unfinished work. You merge it back only when it is tested and ready.",
    },
  ],
};

/* ───────────────────────────── SQL ───────────────────────────── */

const SQL_BREAKS = [
  clock("43:31"),
  clock("1:38:17"),
  clock("2:08:37"),
  clock("3:01:36"),
  clock("3:21:52"),
  clock("3:42:12"),
  clock("4:20:39"),
];

const sql: SeedCourse = {
  youtubeId: "HXV3zeQKqGY",
  slug: "sql-and-databases-for-beginners",
  title: "SQL & Databases for Beginners",
  subtitle: "Design schemas, write queries and join tables with confidence.",
  description:
    "Mike Dane's complete database course, reorganised into seven lessons. You will learn how relational databases work, create and fill tables in MySQL, query them with functions and joins, automate with triggers, and finish by designing your own schema from an ER diagram.",
  category: "Data & SQL",
  level: "Beginner",
  channelTitle: "freeCodeCamp.org",
  durationSeconds: 15639,
  featured: true,
  modules: [
    { title: "Thinking in tables", lessonIndexes: [0, 1] },
    { title: "Querying real data", lessonIndexes: [2, 3, 4] },
    { title: "Automation & schema design", lessonIndexes: [5, 6] },
  ],
  lessons: [
    {
      title: "Databases, Tables & Keys",
      summary:
        "Learn what a relational database is, how tables organise data into rows and columns, and why primary and foreign keys hold everything together.",
      startSeconds: 0,
      endSeconds: SQL_BREAKS[0],
      keyPoints: [
        "A database is an organised collection of data managed by a DBMS such as MySQL.",
        "Tables store data in rows (records) and columns (attributes) of a declared type.",
        "A primary key uniquely identifies each row and can never be NULL or duplicated.",
        "A foreign key is a column that references another table's primary key, creating a relationship.",
      ],
      keyTerms: [
        { term: "Primary key", definition: "A column (or set of columns) that uniquely identifies every row in a table." },
        { term: "Foreign key", definition: "A column that points to a primary key in another table to link the two." },
        { term: "DBMS", definition: "Database management system — the software that stores and serves the database, like MySQL." },
      ],
      quiz: [
        {
          prompt: "Which key uniquely identifies each row in a table?",
          options: ["Foreign key", "Primary key", "Sort key", "Index key"],
          correctIndex: 1,
          explanation: "The primary key is unique for every row and cannot be NULL. Foreign keys reference primary keys.",
          timestampSeconds: 1510,
        },
        {
          prompt: "What is a foreign key?",
          options: [
            "A key imported from another database server",
            "A column that references the primary key of another table",
            "The first column of every table",
            "A password used to connect to the database",
          ],
          correctIndex: 1,
          explanation: "Foreign keys create links between tables by pointing at another table's primary key.",
          timestampSeconds: 1690,
        },
      ],
    },
    {
      title: "SQL Basics, Creating Tables & Inserting Rows",
      summary:
        "Get MySQL running, meet your first SQL statements, define tables with appropriate data types, and add rows with INSERT INTO.",
      startSeconds: SQL_BREAKS[0],
      endSeconds: SQL_BREAKS[1],
      keyPoints: [
        "SQL is the language used to create, read, update and delete data in a relational database.",
        "CREATE TABLE names the table and each column with its data type, such as INT, VARCHAR, DATE or DECIMAL.",
        "VARCHAR(n) stores variable-length text up to n characters; INT stores whole numbers.",
        "INSERT INTO table VALUES (...); adds a new row in the order the columns were declared.",
      ],
      keyTerms: [
        { term: "VARCHAR", definition: "A data type for variable-length text with a maximum length." },
        { term: "CREATE TABLE", definition: "The statement that defines a new table's columns and types." },
        { term: "INSERT INTO", definition: "The statement that adds one or more rows to a table." },
      ],
      quiz: [
        {
          prompt: "Which data type is designed for variable-length text such as a name?",
          options: ["INT", "VARCHAR", "BOOLEAN", "DECIMAL"],
          correctIndex: 1,
          explanation: "VARCHAR holds text of varying length, up to the limit you set in parentheses.",
          timestampSeconds: 4639,
        },
        {
          prompt: "Which statement adds a new row to a table?",
          options: ["ADD ROW INTO table", "INSERT INTO table VALUES (...)", "CREATE ROW table", "UPDATE INTO table (...)"],
          correctIndex: 1,
          explanation: "INSERT INTO names the table and supplies the values for the new row.",
          timestampSeconds: 5525,
        },
      ],
    },
    {
      title: "Constraints, Updates, Deletes & Basic Queries",
      summary:
        "Protect data quality with constraints, change existing rows with UPDATE and DELETE, and start reading data back with SELECT, WHERE, ORDER BY and LIMIT.",
      startSeconds: SQL_BREAKS[1],
      endSeconds: SQL_BREAKS[2],
      keyPoints: [
        "Constraints enforce rules: NOT NULL, UNIQUE, PRIMARY KEY, FOREIGN KEY, DEFAULT and AUTO_INCREMENT.",
        "UPDATE table SET column = value WHERE condition; changes only rows matching the condition.",
        "DELETE FROM table WHERE condition; removes matching rows — without WHERE it empties the table.",
        "SELECT columns FROM table WHERE condition ORDER BY column LIMIT n; shapes a basic query.",
      ],
      keyTerms: [
        { term: "Constraint", definition: "A rule attached to a column or table that limits what data can be stored." },
        { term: "WHERE", definition: "The clause that filters which rows a query or modification affects." },
        { term: "AUTO_INCREMENT", definition: "A column attribute that generates the next number automatically for each new row." },
      ],
      quiz: [
        {
          prompt: "What happens if you run DELETE FROM employees; with no WHERE clause?",
          options: [
            "Nothing, WHERE is required",
            "Every row in the employees table is deleted",
            "Only the first row is deleted",
            "The table structure is removed",
          ],
          correctIndex: 1,
          explanation: "Without WHERE, the statement applies to every row. The table remains, but it is empty.",
          timestampSeconds: 6611,
        },
        {
          prompt: "Which clause filters the rows returned by a SELECT statement?",
          options: ["ORDER BY", "WHERE", "GROUP BY", "LIMIT"],
          correctIndex: 1,
          explanation: "WHERE keeps only the rows that satisfy its condition. ORDER BY only sorts the result.",
          timestampSeconds: 7571,
        },
      ],
    },
    {
      title: "The Company Database, Functions, Wildcards & Unions",
      summary:
        "Build a realistic multi-table company database, summarise data with aggregate functions, match patterns with LIKE, and stack results with UNION.",
      startSeconds: SQL_BREAKS[2],
      endSeconds: SQL_BREAKS[3],
      keyPoints: [
        "COUNT(), SUM(), AVG(), MIN() and MAX() collapse many rows into a single summary value.",
        "GROUP BY groups rows so an aggregate is calculated once per group.",
        "LIKE with % (any number of characters) and _ (one character) matches text patterns.",
        "UNION combines the rows of two compatible SELECT statements and removes duplicates.",
      ],
      keyTerms: [
        { term: "Aggregate function", definition: "A function such as COUNT or AVG that computes one result from many rows." },
        { term: "GROUP BY", definition: "A clause that collects rows with equal values so aggregates can be computed per group." },
        { term: "UNION", definition: "An operator that appends the results of two queries into one result set." },
      ],
      quiz: [
        {
          prompt: "Which aggregate function counts the rows in a result?",
          options: ["SUM()", "COUNT()", "TOTAL()", "LEN()"],
          correctIndex: 1,
          explanation: "COUNT() returns how many rows or non-NULL values match. SUM() adds numeric values instead.",
          timestampSeconds: 8904,
        },
        {
          prompt: "What does the pattern 'A%' match with LIKE?",
          options: ["Text ending in A", "Text containing A anywhere", "Text starting with A, followed by any characters", "Exactly one letter A"],
          correctIndex: 2,
          explanation: "% stands for any number of characters, so 'A%' matches strings whose first character is A.",
          timestampSeconds: 9973,
        },
      ],
    },
    {
      title: "Joins & Nested Queries",
      summary:
        "Combine related tables with joins and write queries inside queries to answer questions that span several tables.",
      startSeconds: SQL_BREAKS[3],
      endSeconds: SQL_BREAKS[4],
      keyPoints: [
        "An INNER JOIN returns only rows where the join condition matches in both tables.",
        "Joins follow the pattern: SELECT ... FROM left JOIN right ON left.key = right.key.",
        "Table aliases (employee AS e) keep multi-table queries readable.",
        "A nested query (subquery) is a complete query used inside another query's WHERE or FROM clause.",
      ],
      keyTerms: [
        { term: "INNER JOIN", definition: "A join that keeps only rows with matching values in both tables." },
        { term: "Subquery", definition: "A query written inside another query to supply values or a derived table." },
        { term: "Alias", definition: "A short temporary name given to a table or column inside a query." },
      ],
      quiz: [
        {
          prompt: "Which join returns only the rows that have matching values in both tables?",
          options: ["INNER JOIN", "FULL JOIN", "OUTER JOIN", "CROSS JOIN"],
          correctIndex: 0,
          explanation: "INNER JOIN keeps rows where the ON condition matches on both sides; unmatched rows are dropped.",
          timestampSeconds: 11076,
        },
        {
          prompt: "What is a nested query?",
          options: [
            "A query that runs on two databases at once",
            "A query written inside another query",
            "A query that has no WHERE clause",
            "A query saved as a table",
          ],
          correctIndex: 1,
          explanation: "A nested query, or subquery, sits inside another statement and feeds its result to the outer query.",
          timestampSeconds: 11629,
        },
      ],
    },
    {
      title: "ON DELETE Actions, Triggers & Automation",
      summary:
        "Control what happens to related rows when data is deleted, and let the database react automatically to changes with triggers.",
      startSeconds: SQL_BREAKS[4],
      endSeconds: SQL_BREAKS[5],
      keyPoints: [
        "ON DELETE SET NULL sets referencing foreign keys to NULL when the parent row is deleted.",
        "ON DELETE CASCADE deletes the child rows automatically along with the parent.",
        "A trigger is a block of SQL attached to a table that fires BEFORE or AFTER an INSERT, UPDATE or DELETE.",
        "Triggers are useful for audit trails and derived data, but keep them small and well documented.",
      ],
      keyTerms: [
        { term: "ON DELETE CASCADE", definition: "A foreign key rule that deletes child rows when their referenced parent row is deleted." },
        { term: "Trigger", definition: "A stored block of SQL that runs automatically in response to a table change." },
        { term: "Audit table", definition: "A table that records changes made to another table, often populated by triggers." },
      ],
      quiz: [
        {
          prompt: "A foreign key is declared with ON DELETE SET NULL. What happens when the referenced row is deleted?",
          options: [
            "The child row is deleted too",
            "The child's foreign key is set to NULL",
            "The delete is blocked",
            "The child row is copied to a backup table",
          ],
          correctIndex: 1,
          explanation: "SET NULL keeps the child row but clears its reference, which requires the column to allow NULL.",
          timestampSeconds: 12172,
        },
        {
          prompt: "When does an AFTER INSERT trigger run?",
          options: [
            "Before the row is validated",
            "After a new row has been inserted into the table",
            "Only when a row is deleted",
            "Once per day as a scheduled job",
          ],
          correctIndex: 1,
          explanation: "AFTER INSERT fires once the insert has completed, so it can use the newly added row.",
          timestampSeconds: 12785,
        },
      ],
    },
    {
      title: "ER Diagrams & Schema Design",
      summary:
        "Plan a database before writing SQL: identify entities and relationships, draw an ER diagram with cardinality, and convert it into normalised tables.",
      startSeconds: SQL_BREAKS[5],
      endSeconds: SQL_BREAKS[6],
      keyPoints: [
        "An ER diagram is a blueprint: entities become tables, attributes become columns, and relationships become keys or junction tables.",
        "Cardinality describes how many of one entity relate to another: one-to-one, one-to-many or many-to-many.",
        "A one-to-many relationship is implemented by putting a foreign key on the 'many' side.",
        "A many-to-many relationship needs a junction table that holds a foreign key for each side.",
      ],
      keyTerms: [
        { term: "Entity", definition: "A real-world person, place, thing or event the database stores information about." },
        { term: "ER diagram", definition: "A visual model of entities, their attributes and the relationships between them." },
        { term: "Junction table", definition: "A table with two foreign keys that resolves a many-to-many relationship." },
      ],
      quiz: [
        {
          prompt: "In an ER diagram, what is an entity?",
          options: [
            "A single row of data",
            "A real-world object or concept the database keeps information about",
            "A SQL keyword used in joins",
            "A type of primary key",
          ],
          correctIndex: 1,
          explanation: "Entities are the things you model — students, courses, orders — and each usually becomes a table.",
          timestampSeconds: 13572,
        },
        {
          prompt: "How is a many-to-many relationship usually converted into tables?",
          options: [
            "Add one extra column to each existing table",
            "Create a junction table with foreign keys to both tables",
            "Store both sets of IDs in a single text column",
            "Many-to-many relationships cannot be stored in SQL",
          ],
          correctIndex: 1,
          explanation: "A junction table (for example, enrollments linking students and courses) holds one foreign key for each side.",
          timestampSeconds: 15034,
        },
      ],
    },
  ],
  placement: [
    {
      lessonIndex: 0,
      prompt: "Which key uniquely identifies each row of a table?",
      options: ["Foreign key", "Primary key", "Super key", "Index key"],
      correctIndex: 1,
      explanation: "The primary key is unique and non-null for every row in the table.",
    },
    {
      lessonIndex: 1,
      prompt: "Which statement inserts a new record into a table?",
      options: ["INSERT INTO", "ADD RECORD", "CREATE ROW", "APPEND TO"],
      correctIndex: 0,
      explanation: "INSERT INTO table VALUES (...) adds a new row.",
    },
    {
      lessonIndex: 2,
      prompt: "Which clause filters rows in a SELECT query?",
      options: ["ORDER BY", "WHERE", "LIMIT", "FROM"],
      correctIndex: 1,
      explanation: "WHERE keeps only the rows that satisfy its condition.",
    },
    {
      lessonIndex: 4,
      prompt: "What does an INNER JOIN return?",
      options: [
        "Every row from both tables, matched or not",
        "Only rows with matching values in both tables",
        "Only rows from the left table",
        "The number of rows in each table",
      ],
      correctIndex: 1,
      explanation: "INNER JOIN keeps rows where the join condition matches on both sides.",
    },
  ],
};

/* ───────────────────────────── Machine Learning ───────────────────────────── */

const ML_BREAKS = [
  clock("0:30:57"),
  clock("0:44:43"),
  clock("1:19:22"),
  clock("1:39:44"),
  clock("2:10:12"),
  clock("3:13:13"),
  clock("3:53:53"),
];

const ml: SeedCourse = {
  youtubeId: "i_LwzRVP7bg",
  slug: "machine-learning-for-everybody",
  title: "Machine Learning for Everybody",
  subtitle: "Classification, regression and clustering explained with hands-on TensorFlow.",
  description:
    "Kylie Ying makes machine learning approachable for absolute beginners. In seven lessons you will prepare real datasets in Colab, implement K-Nearest Neighbors, Naive Bayes, logistic regression, SVMs and neural networks, then explore clustering and PCA.",
  category: "AI & ML",
  level: "Beginner",
  channelTitle: "freeCodeCamp.org",
  durationSeconds: 14033,
  featured: true,
  modules: [
    { title: "Machine learning foundations", lessonIndexes: [0, 1] },
    { title: "Supervised learning in practice", lessonIndexes: [2, 3, 4] },
    { title: "Regression & unsupervised learning", lessonIndexes: [5, 6] },
  ],
  lessons: [
    {
      title: "What Machine Learning Is & How Models Learn",
      summary:
        "Meet the vocabulary: features and labels, classification versus regression, and what actually happens when a model is trained on data.",
      startSeconds: 0,
      endSeconds: ML_BREAKS[0],
      keyPoints: [
        "Machine learning finds patterns in data instead of relying on hand-written rules.",
        "Features are the inputs a model sees; labels are the answers it learns to predict.",
        "Classification predicts a category; regression predicts a continuous number.",
        "Training adjusts the model's parameters so its predictions better match the known labels.",
      ],
      keyTerms: [
        { term: "Feature", definition: "An input variable used to make a prediction, such as a tumour's radius." },
        { term: "Label", definition: "The target answer the model learns to predict in supervised learning." },
        { term: "Training", definition: "The process of adjusting a model's parameters by showing it examples and measuring its error." },
      ],
      quiz: [
        {
          prompt: "What is a feature in machine learning?",
          options: ["The final prediction of the model", "An input variable used to make a prediction", "A row that was removed during cleaning", "The number of layers in a neural network"],
          correctIndex: 1,
          explanation: "Features are the measurable inputs, like radius or texture, that the model uses to predict a label.",
          timestampSeconds: 776,
        },
        {
          prompt: "Which task is a classification problem?",
          options: ["Predicting a house's sale price", "Deciding whether an email is spam or not spam", "Forecasting tomorrow's temperature in degrees", "Estimating a bike rental count"],
          correctIndex: 1,
          explanation: "Classification predicts a discrete category. Prices, temperatures and counts are continuous, so they are regression targets.",
          timestampSeconds: 1073,
        },
      ],
    },
    {
      title: "Preparing Data: Cleaning, Splitting & Scaling",
      summary:
        "Good models start with good data. Learn how to balance classes, scale features and split data so you can trust your evaluation.",
      startSeconds: ML_BREAKS[0],
      endSeconds: ML_BREAKS[1],
      keyPoints: [
        "Real datasets need cleaning: handle missing values, remove useless columns and balance lopsided classes.",
        "Scaling puts features on a comparable range so one large-valued feature does not dominate.",
        "Split data into training and test sets so you can measure performance on examples the model never saw.",
        "Never let test data leak into training, or your evaluation becomes meaningless.",
      ],
      keyTerms: [
        { term: "Balancing", definition: "Adjusting an imbalanced dataset so classes are represented more fairly during training." },
        { term: "Feature scaling", definition: "Transforming features to a similar range, such as 0 to 1, before training." },
        { term: "Train/test split", definition: "Dividing data so one part trains the model and another part evaluates it." },
      ],
      quiz: [
        {
          prompt: "Why split a dataset into training and test sets?",
          options: [
            "To make the dataset smaller and faster to download",
            "To evaluate the model on examples it has never seen during training",
            "To double the number of features",
            "To remove the need for labels",
          ],
          correctIndex: 1,
          explanation: "The test set estimates how well the model generalises. Testing on training data would be overly optimistic.",
          timestampSeconds: 2157,
        },
        {
          prompt: "Why scale features before training a distance-based model like K-Nearest Neighbors?",
          options: [
            "So features with large numeric ranges do not dominate the distance calculation",
            "To reduce the number of rows",
            "To turn regression into classification",
            "Scaling has no effect on distance-based models",
          ],
          correctIndex: 0,
          explanation: "Distances compare every feature, so a feature measured in thousands would drown one measured between 0 and 1.",
          timestampSeconds: 2357,
        },
      ],
    },
    {
      title: "K-Nearest Neighbors & Naive Bayes",
      summary:
        "Implement two intuitive classifiers from scratch: KNN, which votes among the closest examples, and Naive Bayes, which reasons with probabilities.",
      startSeconds: ML_BREAKS[1],
      endSeconds: ML_BREAKS[2],
      keyPoints: [
        "K-Nearest Neighbors stores the training data and classifies a new point by the majority label among its K nearest neighbours.",
        "KNN has no real training phase; choosing K and scaling features matter a lot.",
        "Naive Bayes applies Bayes' theorem, assuming features contribute independently given the class.",
        "Despite that 'naive' assumption, Naive Bayes is fast and works well for tasks like spam filtering and text classification.",
      ],
      keyTerms: [
        { term: "K-Nearest Neighbors", definition: "A classifier that labels a point by majority vote of its K closest training examples." },
        { term: "Naive Bayes", definition: "A probabilistic classifier using Bayes' theorem with an independence assumption between features." },
        { term: "Prior probability", definition: "The base rate of a class before seeing any feature values." },
      ],
      quiz: [
        {
          prompt: "How does K-Nearest Neighbors classify a new data point?",
          options: [
            "It fits a straight line through the data",
            "It takes a majority vote among the labels of the K closest training points",
            "It multiplies the features by learned weights",
            "It picks the label that appears most often in the whole dataset regardless of distance",
          ],
          correctIndex: 1,
          explanation: "KNN measures distance to stored examples, selects the K nearest, and lets them vote on the label.",
          timestampSeconds: 2983,
        },
        {
          prompt: "What core assumption makes Naive Bayes 'naive'?",
          options: [
            "That all data is linearly separable",
            "That every feature is statistically independent given the class",
            "That there are always exactly two classes",
            "That the dataset has no labels",
          ],
          correctIndex: 1,
          explanation: "It multiplies per-feature probabilities as if features were independent, which is rarely true yet often works well.",
          timestampSeconds: 4243,
        },
      ],
    },
    {
      title: "Logistic Regression & Support Vector Machines",
      summary:
        "Move from intuitive classifiers to two workhorses of supervised learning: logistic regression for probabilities and support vector machines for wide-margin boundaries.",
      startSeconds: ML_BREAKS[2],
      endSeconds: ML_BREAKS[3],
      keyPoints: [
        "Despite its name, logistic regression is a classification algorithm.",
        "It applies the sigmoid function to a linear score, producing a probability between 0 and 1.",
        "A support vector machine finds the boundary (hyperplane) that separates classes with the largest possible margin.",
        "SVMs can capture non-linear boundaries with kernels that map data into higher-dimensional spaces.",
      ],
      keyTerms: [
        { term: "Sigmoid function", definition: "S-shaped function that squeezes any real number into a probability between 0 and 1." },
        { term: "Support vector machine", definition: "A classifier that maximises the margin between classes around a separating boundary." },
        { term: "Kernel", definition: "A function that lets an SVM separate classes without explicitly computing higher-dimensional coordinates." },
      ],
      quiz: [
        {
          prompt: "What does logistic regression output for a binary classification problem?",
          options: [
            "A probability between 0 and 1 that the example belongs to the positive class",
            "Any real number without bounds",
            "One of three or more unrelated categories",
            "A cluster id",
          ],
          correctIndex: 0,
          explanation: "The sigmoid turns a linear score into a probability; a threshold such as 0.5 decides the class.",
          timestampSeconds: 4942,
        },
        {
          prompt: "What is a support vector machine trying to find?",
          options: [
            "The mean of each feature",
            "The boundary that separates classes with the widest possible margin",
            "A smaller version of the dataset",
            "The optimal number of clusters",
          ],
          correctIndex: 1,
          explanation: "An SVM chooses the separating hyperplane that leaves the largest margin to the nearest points of each class.",
          timestampSeconds: 5533,
        },
      ],
    },
    {
      title: "Neural Networks & TensorFlow Classification",
      summary:
        "Understand neurons, layers and activation functions, then build, train and evaluate a neural network classifier with TensorFlow on the MAGIC telescope dataset.",
      startSeconds: ML_BREAKS[3],
      endSeconds: ML_BREAKS[4],
      keyPoints: [
        "A neural network stacks layers of neurons, each computing a weighted sum followed by an activation function.",
        "Activation functions add non-linearity, which lets networks learn patterns a straight line cannot.",
        "TensorFlow/Keras models are built layer by layer, then compiled with an optimizer, loss function and metrics.",
        "Training runs for a chosen number of epochs; each epoch is one full pass over the training data.",
      ],
      keyTerms: [
        { term: "Neuron", definition: "A unit that multiplies inputs by weights, adds a bias and applies an activation function." },
        { term: "Activation function", definition: "A non-linear function applied to a neuron's output, such as ReLU or sigmoid." },
        { term: "Epoch", definition: "One complete pass of the training algorithm over the whole training dataset." },
      ],
      quiz: [
        {
          prompt: "Why do neural networks use activation functions?",
          options: [
            "To shuffle the training data",
            "To introduce non-linearity so the network can learn complex patterns",
            "To reduce the number of features automatically",
            "To store the dataset in memory",
          ],
          correctIndex: 1,
          explanation: "Without non-linear activations, stacked layers would collapse into a single linear transformation.",
          timestampSeconds: 6284,
        },
        {
          prompt: "In TensorFlow training, what is an epoch?",
          options: [
            "One single prediction",
            "One complete pass through the entire training dataset",
            "The time it takes to load the data",
            "A single layer of the network",
          ],
          correctIndex: 1,
          explanation: "One epoch means the model has seen every training example once, in mini-batches.",
          timestampSeconds: 7190,
        },
      ],
    },
    {
      title: "Linear Regression & Regression Neural Networks",
      summary:
        "Predict numbers instead of categories: fit a line with linear regression, implement it yourself, then upgrade to a single neuron and a full regression network on the Seoul bikes dataset.",
      startSeconds: ML_BREAKS[4],
      endSeconds: ML_BREAKS[5],
      keyPoints: [
        "Linear regression predicts a continuous target by fitting the best line (or hyperplane) through the data.",
        "A loss function measures how wrong predictions are; training minimises that loss.",
        "A single neuron with a linear activation is essentially linear regression.",
        "For regression neural networks, the output layer has one unit and the loss is typically mean squared error.",
      ],
      keyTerms: [
        { term: "Linear regression", definition: "A model that predicts a continuous value as a weighted sum of input features." },
        { term: "Loss function", definition: "A number that measures prediction error and is reduced during training, such as MSE." },
        { term: "Mean squared error", definition: "The average of squared differences between predicted and actual values." },
      ],
      quiz: [
        {
          prompt: "What kind of target does linear regression predict?",
          options: ["A category label", "A continuous numeric value", "A cluster assignment", "A probability distribution over ten classes"],
          correctIndex: 1,
          explanation: "Linear regression outputs a number on a continuous scale, such as a bike rental count.",
          timestampSeconds: 8112,
        },
        {
          prompt: "What role does the loss function play during training?",
          options: [
            "It measures how wrong the model's predictions are, and training tries to minimise it",
            "It stores the dataset in memory",
            "It selects which features to drop",
            "It converts labels into categories",
          ],
          correctIndex: 0,
          explanation: "The optimizer repeatedly adjusts weights in the direction that lowers the loss.",
          timestampSeconds: 11115,
        },
      ],
    },
    {
      title: "K-Means Clustering & Principal Component Analysis",
      summary:
        "Step into unsupervised learning: group similar seeds with K-Means and compress many features into a few meaningful components with PCA.",
      startSeconds: ML_BREAKS[5],
      endSeconds: ML_BREAKS[6],
      keyPoints: [
        "Unsupervised learning works without labels, looking for structure inside the data itself.",
        "K-Means alternates between assigning points to the nearest centroid and recomputing each centroid as the mean of its cluster.",
        "Principal Component Analysis reduces dimensions by finding new axes that capture the most variance.",
        "K-Means and PCA are often combined: reduce dimensions first, then cluster or visualise.",
      ],
      keyTerms: [
        { term: "Clustering", definition: "Grouping data points so that points in the same group are more similar to each other than to other groups." },
        { term: "Centroid", definition: "The centre of a cluster, computed as the mean of the points assigned to it." },
        { term: "Dimensionality reduction", definition: "Representing data with fewer features while keeping as much useful information as possible." },
      ],
      quiz: [
        {
          prompt: "How does K-Means decide which cluster a data point belongs to?",
          options: [
            "By asking for its label",
            "By assigning it to the cluster whose centroid is nearest",
            "By sorting the points by their first feature",
            "By fitting a straight line through the points",
          ],
          correctIndex: 1,
          explanation: "Each iteration assigns points to the closest centroid, then moves each centroid to the mean of its points.",
          timestampSeconds: 11893,
        },
        {
          prompt: "What is the goal of Principal Component Analysis?",
          options: [
            "To label unlabeled data",
            "To reduce the number of dimensions while preserving as much variance as possible",
            "To maximise the margin between two classes",
            "To increase the number of features for the model",
          ],
          correctIndex: 1,
          explanation: "PCA finds new axes (principal components) ordered by how much variance they explain, letting you drop the rest.",
          timestampSeconds: 12526,
        },
      ],
    },
  ],
  placement: [
    {
      lessonIndex: 0,
      prompt: "Which of these is a regression problem?",
      options: ["Predicting whether a tumour is malignant or benign", "Predicting the price of a house", "Classifying handwritten digits", "Grouping customers into segments"],
      correctIndex: 1,
      explanation: "Price is a continuous number, so predicting it is regression. Categories and clusters are not continuous targets.",
    },
    {
      lessonIndex: 2,
      prompt: "How does K-Nearest Neighbors classify a new point?",
      options: [
        "By taking a majority vote of its K nearest training points",
        "By applying a sigmoid to a weighted sum",
        "By picking the most frequent label in the dataset",
        "By finding the widest separating margin",
      ],
      correctIndex: 0,
      explanation: "KNN looks at the K closest stored examples and lets their labels vote.",
    },
    {
      lessonIndex: 3,
      prompt: "Which model turns a linear score into a probability with the sigmoid function?",
      options: ["K-Means", "Logistic regression", "Principal Component Analysis", "Linear regression"],
      correctIndex: 1,
      explanation: "Logistic regression applies the sigmoid to a linear combination of features to output a probability.",
    },
    {
      lessonIndex: 6,
      prompt: "Which technique groups unlabeled data into K clusters?",
      options: ["Linear regression", "Naive Bayes", "K-Means", "Support vector machines"],
      correctIndex: 2,
      explanation: "K-Means is an unsupervised clustering algorithm that iteratively assigns points to the nearest centroid.",
    },
  ],
};

/* ───────────────────────────── UI/UX Design ───────────────────────────── */

const FIGMA_BREAKS = [clock("30:58"), clock("1:06:38"), clock("1:13:13"), clock("1:19:47"), clock("1:26:21")];

const figma: SeedCourse = {
  youtubeId: "c9Wg6Cb_YlU",
  slug: "ui-ux-design-wireframe-to-figma",
  title: "UI/UX Design: Wireframe to Figma",
  subtitle: "Go from rough wireframes to polished, high-fidelity mockups in Figma.",
  description:
    "Adrian Twarog walks through a complete website design project the way a professional would: wireframing first, then UI layout, then a full visual mockup in Figma. Five lessons break the process into practice-sized steps you can follow with your own project.",
  category: "Design",
  level: "Beginner",
  channelTitle: "freeCodeCamp.org",
  durationSeconds: 5181,
  featured: true,
  modules: [
    { title: "Structure comes first", lessonIndexes: [0, 1] },
    { title: "Designing the mockup in Figma", lessonIndexes: [2, 3, 4] },
  ],
  lessons: [
    {
      title: "Wireframing: Structure Before Pixels",
      summary:
        "Discover how a designer starts a website: understanding the goal, sketching low-fidelity wireframes, and deciding what goes where before touching colour or type.",
      startSeconds: 0,
      endSeconds: FIGMA_BREAKS[0],
      keyPoints: [
        "A wireframe is a low-fidelity sketch of a screen's structure: sections, content and hierarchy.",
        "Wireframes are quick and cheap to change, so explore several layouts before choosing one.",
        "Keep wireframes deliberately rough — greys, boxes and placeholder text — so feedback focuses on structure.",
        "Decide what each screen must communicate and the order users should notice it.",
      ],
      keyTerms: [
        { term: "Wireframe", definition: "A simplified structural sketch of a page that shows layout and content hierarchy without visual polish." },
        { term: "Low-fidelity", definition: "Deliberately rough and quick, used to explore ideas before investing in detail." },
        { term: "Visual hierarchy", definition: "Arranging elements so users notice the most important things first." },
      ],
      quiz: [
        {
          prompt: "What is the main purpose of a wireframe?",
          options: [
            "To finalise brand colours and fonts",
            "To agree on page structure and content hierarchy before visual polish",
            "To write production-ready HTML and CSS",
            "To export images for the client",
          ],
          correctIndex: 1,
          explanation: "Wireframes settle layout, content and priority quickly, while changes are still cheap.",
          timestampSeconds: 207,
        },
        {
          prompt: "Why keep wireframes intentionally low-fidelity?",
          options: [
            "Because design software cannot draw detailed shapes",
            "So feedback focuses on structure and flow instead of colours and decoration",
            "To make them load faster in the browser",
            "Because clients cannot understand high-fidelity designs",
          ],
          correctIndex: 1,
          explanation: "When a sketch looks unfinished, people comment on what matters — arrangement and clarity — not the shade of blue.",
          timestampSeconds: 1107,
        },
      ],
    },
    {
      title: "UI Layout: Grids, Alignment & Spacing",
      summary:
        "Turn rough wireframes into a real layout: columns and grids, alignment, whitespace and a clear visual hierarchy that guides the eye.",
      startSeconds: FIGMA_BREAKS[0],
      endSeconds: FIGMA_BREAKS[1],
      keyPoints: [
        "A column grid gives every element a shared alignment system across the page.",
        "Alignment and consistent spacing make a layout feel calm and intentional.",
        "Whitespace is not wasted space; it groups related items and lets important content breathe.",
        "Size, weight, contrast and position create visual hierarchy so users know where to look first.",
      ],
      keyTerms: [
        { term: "Layout grid", definition: "A set of columns, rows and gutters used to align elements consistently." },
        { term: "Whitespace", definition: "Empty space around and between elements that improves grouping and readability." },
        { term: "Alignment", definition: "Placing elements along shared edges or axes so the layout feels ordered." },
      ],
      quiz: [
        {
          prompt: "What is the main benefit of using a column grid in your layout?",
          options: [
            "It automatically writes responsive CSS",
            "It keeps elements aligned and spacing consistent across a page",
            "It chooses colours that pass contrast checks",
            "It reduces the number of images you need",
          ],
          correctIndex: 1,
          explanation: "A grid provides shared edges and gutters, so everything lines up and the rhythm stays even.",
          timestampSeconds: 2158,
        },
        {
          prompt: "What does visual hierarchy help a user do?",
          options: [
            "Know the order in which to notice and read content",
            "Download images faster",
            "Change the website's colour theme",
            "Navigate back to the previous page",
          ],
          correctIndex: 0,
          explanation: "Hierarchy uses size, weight, colour and position to show what matters most and where to look next.",
          timestampSeconds: 2758,
        },
      ],
    },
    {
      title: "Mockup Foundations: Type, Colour & Components",
      summary:
        "Move into Figma's high-fidelity mockup phase: set a type scale, choose a colour palette, and start turning repeated elements into reusable components.",
      startSeconds: FIGMA_BREAKS[1],
      endSeconds: FIGMA_BREAKS[2],
      keyPoints: [
        "A high-fidelity mockup adds real typography, colour, imagery and spacing to the wireframe's structure.",
        "Limit yourself to a small type scale (for example, 2–3 font sizes and weights per screen) to keep pages coherent.",
        "Choose colours with intent: a primary brand colour, neutrals for text and surfaces, and accents used sparingly.",
        "Components let you design an element once and reuse it everywhere, keeping instances in sync.",
      ],
      keyTerms: [
        { term: "High-fidelity mockup", definition: "A realistic visual representation of a screen including typography, colour and imagery." },
        { term: "Type scale", definition: "A limited set of font sizes and weights used consistently throughout a design." },
        { term: "Component", definition: "A reusable design element, such as a button, whose instances update together." },
      ],
      quiz: [
        {
          prompt: "What makes a mockup 'high-fidelity' compared with a wireframe?",
          options: [
            "It contains real typography, colour, imagery and detailed spacing",
            "It only uses black and white boxes",
            "It has no fixed layout yet",
            "It is drawn by hand on paper",
          ],
          correctIndex: 0,
          explanation: "High fidelity means the design looks close to the finished product, including visual styling and real content.",
          timestampSeconds: 4088,
        },
        {
          prompt: "Why turn a button into a Figma component?",
          options: [
            "It makes the file smaller",
            "You design it once and every instance stays consistent when you update the main component",
            "It converts the button into working HTML",
            "It is required before you can pick colours",
          ],
          correctIndex: 1,
          explanation: "Components keep repeated UI consistent and let one change propagate to every instance.",
          timestampSeconds: 4198,
        },
      ],
    },
    {
      title: "Mockup Craft: Refining the Details",
      summary:
        "Polish the design: improve readability with contrast, apply a consistent spacing rhythm, and refine buttons, forms and imagery until the page feels professional.",
      startSeconds: FIGMA_BREAKS[2],
      endSeconds: FIGMA_BREAKS[3],
      keyPoints: [
        "Contrast between text and its background is the quickest win for readability and accessibility.",
        "A consistent spacing scale (4, 8, 16, 24, 32…) gives a layout rhythm and removes guesswork.",
        "Design interactive elements such as buttons and inputs in every state: default, hover, focus and disabled.",
        "Choose imagery that supports the message, and keep its style consistent across the page.",
      ],
      keyTerms: [
        { term: "Contrast", definition: "The difference in brightness or colour between elements, especially text and its background." },
        { term: "Spacing scale", definition: "A fixed set of spacing values reused throughout a design for consistency." },
        { term: "State", definition: "A visual variation of a component that shows how it responds, such as hover or disabled." },
      ],
      quiz: [
        {
          prompt: "Which change most directly improves the readability of body text?",
          options: [
            "Adding a drop shadow to every word",
            "Increasing contrast between the text and its background",
            "Making every line uppercase",
            "Placing text over a busy photo",
          ],
          correctIndex: 1,
          explanation: "Strong contrast, combined with comfortable size and line height, makes text easy to read.",
          timestampSeconds: 4513,
        },
        {
          prompt: "Why use a consistent spacing scale?",
          options: [
            "It makes the page load faster",
            "It gives the layout a predictable rhythm and keeps decisions consistent",
            "It replaces the need for a grid",
            "It forces all elements to be the same size",
          ],
          correctIndex: 1,
          explanation: "Reusing a small set of spacing values creates harmony and prevents arbitrary gaps.",
          timestampSeconds: 4643,
        },
      ],
    },
    {
      title: "Mockup Polish, Prototyping & Handoff",
      summary:
        "Finish the project: link frames into a clickable prototype, tidy layers and shared styles, and prepare the design so developers can build it accurately.",
      startSeconds: FIGMA_BREAKS[3],
      endSeconds: FIGMA_BREAKS[4],
      keyPoints: [
        "Figma's Prototype mode connects frames with interactions to simulate clicks and navigation.",
        "Prototyping lets you and stakeholders test a flow before a single line of code is written.",
        "Organise layers, name components clearly and reuse styles so the file is easy to navigate.",
        "A good handoff shares spacing, type and colour styles plus notes on behaviour, not just a picture.",
      ],
      keyTerms: [
        { term: "Prototype", definition: "A clickable simulation of a design that links screens together to demonstrate a flow." },
        { term: "Interaction", definition: "A rule in a prototype such as 'on click, navigate to frame X'." },
        { term: "Handoff", definition: "The process of giving developers everything they need to implement a design faithfully." },
      ],
      quiz: [
        {
          prompt: "In Figma, what does Prototype mode let you do?",
          options: [
            "Write CSS for the selected frame",
            "Link frames and add interactions so you can click through the design",
            "Automatically generate the final copy",
            "Compress images for the web",
          ],
          correctIndex: 1,
          explanation: "Prototype mode wires frames together with interactions, turning static mockups into a clickable flow.",
          timestampSeconds: 4887,
        },
        {
          prompt: "Which practice helps developers implement your design accurately?",
          options: [
            "Flattening everything into one image without notes",
            "Organised layers, named components and shared text, colour and spacing styles",
            "Using as many one-off font sizes as possible",
            "Keeping the final design only in your head",
          ],
          correctIndex: 1,
          explanation: "Structured files and shared styles communicate exact values and intent, reducing guesswork during development.",
          timestampSeconds: 5037,
        },
      ],
    },
  ],
  placement: [
    {
      lessonIndex: 0,
      prompt: "When should you start adding final colours and typography to a page design?",
      options: [
        "Before deciding what content goes on the page",
        "After the structure and wireframes are agreed",
        "Only after the site is live",
        "At the same time as the very first sketch",
      ],
      correctIndex: 1,
      explanation: "Wireframes settle structure first. Visual polish comes once the layout and content hierarchy work.",
    },
    {
      lessonIndex: 1,
      prompt: "What is the biggest benefit of a column grid?",
      options: [
        "It automatically writes responsive code",
        "It keeps elements aligned and spacing consistent across layouts",
        "It picks accessible colour palettes",
        "It removes the need for whitespace",
      ],
      correctIndex: 1,
      explanation: "Columns give elements shared edges so pages feel ordered and consistent.",
    },
    {
      lessonIndex: 3,
      prompt: "What is the difference between a wireframe and a mockup?",
      options: [
        "A wireframe shows structure roughly; a mockup shows the realistic visual design",
        "A mockup is drawn on paper; a wireframe is made in Figma",
        "A wireframe includes final colours; a mockup does not",
        "They are two names for the same thing",
      ],
      correctIndex: 0,
      explanation: "Wireframes are low-fidelity structural sketches. Mockups add typography, colour, imagery and polish.",
    },
  ],
};

/* ───────────────────────────── React ───────────────────────────── */

const REACT_BREAKS = [
  clock("21:04"),
  clock("33:11"),
  clock("50:44"),
  clock("1:00:00"),
  clock("1:05:04"),
  clock("1:14:15"),
  clock("1:20:04"),
];

const react: SeedCourse = {
  youtubeId: "SqcY0GlETPk",
  slug: "react-for-beginners",
  title: "React for Beginners",
  subtitle: "Components, props and state — build your first React app the right way.",
  description:
    "Mosh Hamedani's beginner-friendly React course with TypeScript, split into seven practical lessons. You will build components, render lists and conditionals, handle events, manage state with hooks, pass props and functions, and complete two reusable-component exercises.",
  category: "Web Development",
  level: "Beginner",
  channelTitle: "Programming with Mosh",
  durationSeconds: 4804,
  featured: true,
  modules: [
    { title: "Getting started", lessonIndexes: [0, 1] },
    { title: "Making components interactive", lessonIndexes: [2, 3, 4] },
    { title: "Practice exercises", lessonIndexes: [5, 6] },
  ],
  lessons: [
    {
      title: "What React Is & Your First Component",
      summary:
        "Set up a modern React project, tour the folder structure, create your first component and understand how React turns components into what you see on screen.",
      startSeconds: 0,
      endSeconds: REACT_BREAKS[0],
      keyPoints: [
        "React is a JavaScript library for building user interfaces from small, reusable components.",
        "A component is a function that returns JSX — HTML-like markup written inside JavaScript.",
        "Vite (create-vite) is the modern, fast way to start a React + TypeScript project.",
        "React keeps a virtual representation of the UI and efficiently updates the real DOM when data changes.",
      ],
      keyTerms: [
        { term: "Component", definition: "A reusable, self-contained piece of UI, usually a function that returns JSX." },
        { term: "JSX", definition: "Syntax that lets you write HTML-like markup directly inside JavaScript." },
        { term: "Virtual DOM", definition: "React's lightweight in-memory copy of the UI used to calculate minimal DOM updates." },
      ],
      quiz: [
        {
          prompt: "What is React best described as?",
          options: [
            "A database for web applications",
            "A JavaScript library for building user interfaces from reusable components",
            "A programming language that replaces JavaScript",
            "A CSS framework for styling pages",
          ],
          correctIndex: 1,
          explanation: "React is a UI library: you describe interfaces as components, and React updates the DOM when data changes.",
          timestampSeconds: 193,
        },
        {
          prompt: "What does a React function component return?",
          options: ["A string of CSS", "A JSX element describing part of the UI", "A new HTML file", "A database query"],
          correctIndex: 1,
          explanation: "Function components return JSX, which React renders into the page.",
          timestampSeconds: 740,
        },
      ],
    },
    {
      title: "Building Components: Lists, Fragments & Conditionals",
      summary:
        "Compose UIs from components, render arrays of data with keys, group elements with fragments, and show or hide content with conditional rendering.",
      startSeconds: REACT_BREAKS[0],
      endSeconds: REACT_BREAKS[1],
      keyPoints: [
        "Components can render other components, letting you build complex screens from small pieces.",
        "Use .map() to turn an array into JSX elements, and give each item a stable key prop.",
        "Fragments (<>...</>) group elements without adding an extra wrapper to the DOM.",
        "Conditional rendering shows UI based on data: a ternary for either/or, or && for show/hide.",
      ],
      keyTerms: [
        { term: "key", definition: "A stable identifier React uses to track list items between renders." },
        { term: "Fragment", definition: "A wrapper that groups elements without creating an extra DOM node." },
        { term: "Conditional rendering", definition: "Returning different JSX depending on the current data or state." },
      ],
      quiz: [
        {
          prompt: "Why does React ask for a key prop when rendering a list?",
          options: [
            "To style each item differently",
            "So React can identify which items were added, removed or changed between renders",
            "To make the list sortable by the user",
            "Keys are only required for search engine optimisation",
          ],
          correctIndex: 1,
          explanation: "Keys give list items stable identities so React can update only what changed.",
          timestampSeconds: 1842,
        },
        {
          prompt: "Why would you wrap elements in a React fragment (<>...</>)?",
          options: [
            "To group multiple elements without adding an extra element to the DOM",
            "To make the elements load faster from the server",
            "To share state between components",
            "To apply global CSS styles",
          ],
          correctIndex: 0,
          explanation: "Fragments satisfy JSX's single-parent rule without introducing unnecessary wrapper divs.",
          timestampSeconds: 1665,
        },
      ],
    },
    {
      title: "Events & Managing State",
      summary:
        "Respond to clicks and typing with event handlers, then make components remember values with React's state hook and watch the UI update automatically.",
      startSeconds: REACT_BREAKS[1],
      endSeconds: REACT_BREAKS[2],
      keyPoints: [
        "Pass a function to onClick, onChange and other props — not a function call.",
        "useState returns the current value and a setter function; call the setter to request an update.",
        "When state changes, React re-renders the component so the screen reflects the new value.",
        "Use the previous state form setCount(c => c + 1) when the next value depends on the old one.",
      ],
      keyTerms: [
        { term: "State", definition: "Data owned by a component that can change over time and trigger re-renders." },
        { term: "useState", definition: "A React hook that adds a piece of state to a function component." },
        { term: "Event handler", definition: "A function passed to an element's event prop, such as onClick, to respond to user actions." },
      ],
      quiz: [
        {
          prompt: "Which hook adds local state to a function component?",
          options: ["useEffect", "useState", "useContext", "useRef"],
          correctIndex: 1,
          explanation: "useState returns the current state value and a setter that updates it.",
          timestampSeconds: 2803,
        },
        {
          prompt: "What happens when you call a state setter with a new value?",
          options: [
            "The page reloads from the server",
            "React re-renders the component with the updated state",
            "Nothing changes until you refresh the browser",
            "The component is permanently deleted",
          ],
          correctIndex: 1,
          explanation: "State updates trigger React to re-run the component and reconcile the UI with the new data.",
          timestampSeconds: 2983,
        },
      ],
    },
    {
      title: "Props: Passing Data & Functions Down",
      summary:
        "Feed components with data through props, pass callback functions so children can notify parents, and build a clear mental model of state versus props.",
      startSeconds: REACT_BREAKS[2],
      endSeconds: REACT_BREAKS[3],
      keyPoints: [
        "Props are inputs passed to a component as attributes, and they are read-only inside the child.",
        "Pass functions as props (for example onClick) so a child can ask its parent to change state.",
        "State is owned and managed inside a component; props are owned by the parent and received by the child.",
        "When a child needs to change data it does not own, it calls a function prop instead of mutating props.",
      ],
      keyTerms: [
        { term: "Props", definition: "Read-only inputs passed from a parent component to a child component." },
        { term: "Callback prop", definition: "A function passed down as a prop so a child can notify its parent of an event." },
        { term: "Unidirectional data flow", definition: "The pattern where data flows down through props and events flow back up via callbacks." },
      ],
      quiz: [
        {
          prompt: "Can a child component change the props it receives?",
          options: [
            "Yes, by assigning to the prop directly",
            "No — props are read-only; the child asks the parent to change them by calling a function prop",
            "Only if the prop is a number",
            "Only inside an event handler",
          ],
          correctIndex: 1,
          explanation: "Props are immutable to the child. The parent owns the data and passes a callback for change requests.",
          timestampSeconds: 3164,
        },
        {
          prompt: "How does a parent pass data to a child component?",
          options: [
            "By writing attributes on the child's JSX tag",
            "By importing the child's state directly",
            "Data can only be passed from child to parent",
            "Through a global CSS variable",
          ],
          correctIndex: 0,
          explanation: "Whatever attributes you put on <Child name=\"Ada\" /> arrive in the child's props object.",
          timestampSeconds: 3074,
        },
      ],
    },
    {
      title: "Children & React Dev Tools",
      summary:
        "Compose components by wrapping content in them with the children prop, then inspect and debug your component tree using React Developer Tools.",
      startSeconds: REACT_BREAKS[3],
      endSeconds: REACT_BREAKS[4],
      keyPoints: [
        "Whatever you put between a component's opening and closing tags arrives as props.children.",
        "The children prop lets you build layout and wrapper components that accept arbitrary content.",
        "React Developer Tools adds a Components panel to your browser for inspecting the tree, props and state.",
        "DevTools helps you confirm what actually rendered and spot unnecessary or incorrect updates.",
      ],
      keyTerms: [
        { term: "children", definition: "A special prop holding the content placed between a component's opening and closing tags." },
        { term: "React DevTools", definition: "A browser extension that lets you inspect React component trees, props and state." },
      ],
      quiz: [
        {
          prompt: "What is the children prop?",
          options: [
            "An array of all components in the app",
            "The content placed between a component's opening and closing tags",
            "A list of child routes in the router",
            "The first prop a component declares in TypeScript",
          ],
          correctIndex: 1,
          explanation: "React passes nested JSX into the wrapper component as props.children so it can decide where to render it.",
          timestampSeconds: 3630,
        },
        {
          prompt: "What can you do with React Developer Tools?",
          options: [
            "Inspect the component tree along with each component's props and state",
            "Automatically write tests for every component",
            "Compile TypeScript into JavaScript",
            "Deploy the app to production",
          ],
          correctIndex: 0,
          explanation: "The Components panel shows the live tree so you can see exactly which props and state each component received.",
          timestampSeconds: 3800,
        },
      ],
    },
    {
      title: "Exercise: Building a Reusable Button",
      summary:
        "Apply everything so far by designing a Button component with typed props: custom label, colour variant and click behaviour, reused in several places.",
      startSeconds: REACT_BREAKS[4],
      endSeconds: REACT_BREAKS[5],
      keyPoints: [
        "A reusable Button accepts props such as children (the label), color or variant, and onClick.",
        "TypeScript interfaces describe the props a component accepts so mistakes surface while coding.",
        "Making props optional with ? keeps the component convenient for common cases.",
        "Forward the click handler to the underlying <button> so the component behaves like a native button.",
      ],
      keyTerms: [
        { term: "Reusable component", definition: "A component designed with props so it can be used in many contexts without rewriting it." },
        { term: "Props interface", definition: "A TypeScript type describing the names and types of props a component accepts." },
      ],
      quiz: [
        {
          prompt: "How do you make a Button component reusable with different labels?",
          options: [
            "Create a separate component for every label",
            "Accept the label through children or a prop and render it inside the button",
            "Hard-code the label and edit it each time",
            "Use a global variable for the label",
          ],
          correctIndex: 1,
          explanation: "Passing the label as children or a text prop lets one Button component serve every label.",
          timestampSeconds: 4024,
        },
        {
          prompt: "Why define a TypeScript interface for a component's props?",
          options: [
            "It makes the button render faster in the browser",
            "It catches wrong prop names or types at compile time and documents the component's API",
            "It is required for CSS modules to work",
            "It automatically adds click handlers",
          ],
          correctIndex: 1,
          explanation: "Typed props turn mistakes like a misspelt prop into editor errors before the code ever runs.",
          timestampSeconds: 4154,
        },
      ],
    },
    {
      title: "Exercise: Showing an Alert",
      summary:
        "Build an Alert component that appears only when needed and can be dismissed — practising conditional rendering, state and callback props together.",
      startSeconds: REACT_BREAKS[5],
      endSeconds: REACT_BREAKS[6],
      keyPoints: [
        "Render an Alert conditionally with {hasAlert && <Alert ... />} so nothing appears when it is hidden.",
        "The parent holds the visibility state and passes a function prop such as onClose to the Alert.",
        "Clicking the close button calls the callback, the parent updates state, and the Alert disappears.",
        "Small exercises like this combine state, props, events and conditional rendering — the core of everyday React.",
      ],
      keyTerms: [
        { term: "Controlled visibility", definition: "A pattern where a parent decides whether a child component is rendered." },
      ],
      quiz: [
        {
          prompt: "How do you render an Alert only when it should be visible?",
          options: [
            "Use conditional rendering, such as {hasAlert && <Alert />} or a ternary",
            "Always render it and hide it by deleting its CSS file",
            "Call React.hide()",
            "Put it in a separate HTML file",
          ],
          correctIndex: 0,
          explanation: "In JSX, && renders the element only when the condition is truthy; a ternary chooses between two elements.",
          timestampSeconds: 4515,
        },
        {
          prompt: "How does clicking the Alert's close button make the alert disappear?",
          options: [
            "The Alert deletes itself from the DOM directly",
            "The Alert calls a function prop that tells the parent to update its state and stop rendering the Alert",
            "The browser automatically hides any element with a close button",
            "React reloads the page",
          ],
          correctIndex: 1,
          explanation: "The parent owns the visibility state. The child invokes the callback prop, and the parent's state change hides the Alert.",
          timestampSeconds: 4635,
        },
      ],
    },
  ],
  placement: [
    {
      lessonIndex: 0,
      prompt: "What is a React component?",
      options: [
        "A CSS class that styles a section of the page",
        "A reusable UI building block, typically a function that returns JSX",
        "A database table that stores UI state",
        "A browser extension for debugging",
      ],
      correctIndex: 1,
      explanation: "Components are functions (or classes) that return JSX and can be composed into larger interfaces.",
    },
    {
      lessonIndex: 2,
      prompt: "Which hook would you use to remember a counter value between renders?",
      options: ["useState", "useMemo", "useRef", "useId"],
      correctIndex: 0,
      explanation: "useState gives a component a piece of state and a setter that triggers re-renders when called.",
    },
    {
      lessonIndex: 3,
      prompt: "Props are best described as…",
      options: [
        "Mutable data owned by the child component",
        "Read-only inputs passed from a parent component to a child",
        "Global variables shared by every component",
        "CSS variables scoped to a component",
      ],
      correctIndex: 1,
      explanation: "Parents pass data down through props. Children treat props as read-only and use callback props to request changes.",
    },
  ],
};

/* ───────────────────────────── CS50P ───────────────────────────── */

const CS50_BREAKS = [
  clock("1:50:24"),
  clock("4:07:10"),
  clock("6:09:15"),
  clock("8:32:32"),
  clock("10:37:35"),
  clock("13:28:47"),
  clock("15:57:48"),
];

const cs50p: SeedCourse = {
  youtubeId: "nLRL_NcnK-4",
  slug: "cs50-introduction-to-programming-with-python",
  title: "CS50's Introduction to Programming with Python",
  subtitle: "Harvard's full Python course: functions, testing, files, regex and OOP.",
  description:
    "Dr. David J. Malan's complete CS50P lectures, reorganised into seven study sessions. You will move from functions and loops to exception handling, third-party libraries, unit testing, file I/O, regular expressions, classes and advanced Python features.",
  category: "Python",
  level: "Beginner",
  channelTitle: "freeCodeCamp.org",
  durationSeconds: 57468,
  featured: false,
  modules: [
    { title: "Core language", lessonIndexes: [0, 1] },
    { title: "Robust programs & real data", lessonIndexes: [2, 3, 4] },
    { title: "Objects & advanced Python", lessonIndexes: [5, 6] },
  ],
  lessons: [
    {
      title: "Functions, Variables & Your First Programs",
      summary:
        "Start from zero with Harvard's introduction: write and call functions, use parameters and return values, work with strings and numbers, and build interactive programs.",
      startSeconds: 0,
      endSeconds: CS50_BREAKS[0],
      keyPoints: [
        "Use def to define a function, give it parameters, and use return to send a result back to the caller.",
        "print() accepts keyword arguments such as sep and end to control spacing and line endings.",
        "input() returns a string; int() and float() convert it, and invalid text raises ValueError.",
        "f-strings (f\"{name}\") format values cleanly, and string methods like .strip(), .split() and .title() clean text.",
      ],
      keyTerms: [
        { term: "Parameter", definition: "A named input in a function definition that receives an argument when the function is called." },
        { term: "f-string", definition: "A formatted string literal prefixed with f that embeds expressions inside braces." },
        { term: "Scope", definition: "The region of a program where a variable name is visible and usable." },
      ],
      quiz: [
        {
          prompt: "What does int(input(\"Number: \")) do?",
          options: [
            "Reads text from the user and converts it to an integer, raising ValueError if it is not numeric",
            "Prints a number and waits for Enter",
            "Generates a random integer",
            "Reads a number without ever raising an error",
          ],
          correctIndex: 0,
          explanation: "input() returns a string and int() parses it. Text like \"cat\" causes a ValueError unless handled.",
          timestampSeconds: 1488,
        },
        {
          prompt: "What does a return statement do inside a function?",
          options: [
            "Prints the result to the terminal",
            "Sends a value back to the caller and exits the function immediately",
            "Restarts the function from the first line",
            "Deletes the function from memory",
          ],
          correctIndex: 1,
          explanation: "return hands a value back and ends the function call; any code after it in that call does not run.",
          timestampSeconds: 2688,
        },
      ],
    },
    {
      title: "Conditionals & Loops",
      summary:
        "Control the flow of your programs: make decisions with if, elif and else, combine conditions with and/or/not, and repeat work with while and for loops.",
      startSeconds: CS50_BREAKS[0],
      endSeconds: CS50_BREAKS[1],
      keyPoints: [
        "if / elif / else picks exactly one branch based on the first true condition.",
        "Python treats 0, empty strings, empty lists and None as falsy; most other values are truthy.",
        "Use while when you do not know how many iterations you need, and for when you iterate over a sequence.",
        "range(start, stop, step) produces numbers; break exits a loop early and continue skips to the next iteration.",
      ],
      keyTerms: [
        { term: "Boolean", definition: "A value that is either True or False, produced by comparisons and logical operators." },
        { term: "Control flow", definition: "The order in which statements run, shaped by conditionals, loops and function calls." },
        { term: "Iteration", definition: "One pass through a loop's body, or the act of repeating over a sequence." },
      ],
      quiz: [
        {
          prompt: "Which keyword handles all remaining cases after a series of if and elif checks?",
          options: ["else", "finally", "default", "otherwise"],
          correctIndex: 0,
          explanation: "else runs only when none of the preceding if/elif conditions were true.",
          timestampSeconds: 7224,
        },
        {
          prompt: "How many times does the body of `for i in range(3):` execute?",
          options: ["Two times, with i equal to 1 and 2", "Three times, with i equal to 0, 1 and 2", "Four times, with i equal to 0 through 3", "Forever until you break"],
          correctIndex: 1,
          explanation: "range(3) starts at 0 and stops before 3, giving 0, 1 and 2 — three iterations.",
          timestampSeconds: 10583,
        },
      ],
    },
    {
      title: "Exceptions & Third-Party Libraries",
      summary:
        "Write programs that fail gracefully: catch specific exceptions, raise your own errors, and pull in third-party packages, APIs and JSON data.",
      startSeconds: CS50_BREAKS[1],
      endSeconds: CS50_BREAKS[2],
      keyPoints: [
        "Wrap risky code in try and handle specific errors with except ValueError or except ZeroDivisionError.",
        "Raise your own errors with raise ValueError(\"message\") when input is not acceptable.",
        "pip install downloads third-party packages such as requests, and import makes them available.",
        "APIs let your program request data over HTTP; requests.get(url).json() turns a JSON response into Python dictionaries and lists.",
      ],
      keyTerms: [
        { term: "Exception", definition: "An error raised while code runs, such as ValueError or FileNotFoundError." },
        { term: "API", definition: "An interface one program uses to request data or actions from another, often over HTTP." },
        { term: "JSON", definition: "A text format for structured data that maps naturally to Python dictionaries and lists." },
      ],
      quiz: [
        {
          prompt: "Why is catching a specific exception like ValueError better than a bare except?",
          options: [
            "Specific handlers run faster",
            "A bare except also hides unrelated bugs, while specific handlers only handle the error you expected",
            "Python does not allow bare except statements",
            "Bare except statements cannot use print()",
          ],
          correctIndex: 1,
          explanation: "Catching only what you anticipate keeps real bugs visible instead of silently swallowing them.",
          timestampSeconds: 15430,
        },
        {
          prompt: "What does requests.get(url).json() give you?",
          options: [
            "The raw HTML of the page as a string",
            "The decoded JSON response as Python lists and dictionaries",
            "A saved file on disk",
            "A status code only",
          ],
          correctIndex: 1,
          explanation: "requests fetches the response, and .json() parses JSON text into familiar Python data structures.",
          timestampSeconds: 18395,
        },
      ],
    },
    {
      title: "Unit Tests & File I/O",
      summary:
        "Test your code with pytest and assertions, organise tests in a folder, then read and write text, CSV and other files safely with Python's file handling tools.",
      startSeconds: CS50_BREAKS[2],
      endSeconds: CS50_BREAKS[3],
      keyPoints: [
        "A unit test checks one small piece of behaviour automatically and reports pass or fail.",
        "pytest discovers functions named test_* and runs their assert statements.",
        "Group tests in a tests/ folder and use pytest to run them all with one command.",
        "open() with the with statement closes files automatically, even if an exception occurs.",
        "Use the csv module to read and write rows reliably instead of splitting lines by hand.",
      ],
      keyTerms: [
        { term: "Unit test", definition: "An automated test that verifies one small unit of code in isolation." },
        { term: "assert", definition: "A statement that checks a condition and fails the test if it is false." },
        { term: "Context manager", definition: "An object used with with that sets up and cleans up a resource such as an open file." },
      ],
      quiz: [
        {
          prompt: "What is a unit test?",
          options: [
            "A small automated check that one unit of code behaves as expected",
            "A manual checklist a user follows before release",
            "A type of database index",
            "A comment describing what a function does",
          ],
          correctIndex: 0,
          explanation: "Unit tests call a function with chosen inputs and assert that the outputs are correct, catching regressions automatically.",
          timestampSeconds: 22755,
        },
        {
          prompt: "Why prefer `with open(\"data.csv\") as f:` over calling `f = open(...)` and `f.close()` separately?",
          options: [
            "It reads files faster",
            "It closes the file automatically when the block ends, even if an error occurs",
            "It converts the file to JSON",
            "It prevents other programs from reading the file",
          ],
          correctIndex: 1,
          explanation: "The with statement is a context manager: it guarantees cleanup when the block exits, even on exceptions.",
          timestampSeconds: 25822,
        },
      ],
    },
    {
      title: "Regular Expressions",
      summary:
        "Describe patterns instead of listing cases: validate inputs, search text and transform strings using Python's re module.",
      startSeconds: CS50_BREAKS[3],
      endSeconds: CS50_BREAKS[4],
      keyPoints: [
        "re.search(pattern, text) scans anywhere in the text; re.match anchors at the start; re.fullmatch requires the whole string to match.",
        "Character classes like [a-z], \\d and \\w, plus quantifiers *, +, ? and {n}, build flexible patterns.",
        "Anchors ^ and $ pin a pattern to the start and end of the string.",
        "Groups in parentheses capture pieces of a match, and re.sub replaces matching text.",
      ],
      keyTerms: [
        { term: "Regular expression", definition: "A compact language for describing text patterns and matching against strings." },
        { term: "re.search", definition: "A function that returns a match object if the pattern occurs anywhere in the string." },
        { term: "Character class", definition: "A set of characters written in brackets, like [aeiou], that matches any one of them." },
      ],
      quiz: [
        {
          prompt: "Which function finds a pattern anywhere inside a string and returns a match object?",
          options: ["re.search", "re.find", "re.locate", "re.has"],
          correctIndex: 0,
          explanation: "re.search scans the whole string and returns the first match; re.fullmatch requires the entire string to match.",
          timestampSeconds: 31352,
        },
        {
          prompt: "In a regular expression, what does the + quantifier mean?",
          options: ["Zero or one of the preceding element", "One or more of the preceding element", "Exactly one of the preceding element", "The start of the string"],
          correctIndex: 1,
          explanation: "+ requires at least one occurrence of the preceding character or group, while * allows zero.",
          timestampSeconds: 32552,
        },
      ],
    },
    {
      title: "Object-Oriented Programming",
      summary:
        "Model real-world concepts with classes and objects: initialise attributes with __init__, define methods and properties, and share behaviour through inheritance.",
      startSeconds: CS50_BREAKS[4],
      endSeconds: CS50_BREAKS[5],
      keyPoints: [
        "__init__ initialises a new object's instance variables when the class is called.",
        "Methods are functions inside a class whose first parameter, self, is the instance.",
        "Special methods like __str__ and __len__ let your objects work with print() and len().",
        "@property exposes a method like an attribute, so you can validate values on read or write.",
        "A subclass inherits from a parent class with class Student(Person) and can override methods or call super().__init__().",
      ],
      keyTerms: [
        { term: "Class", definition: "A blueprint defining the attributes and methods shared by a kind of object." },
        { term: "Instance variable", definition: "Data stored on an individual object, usually assigned via self in __init__." },
        { term: "Property", definition: "A method decorated with @property that is accessed like an attribute." },
      ],
      quiz: [
        {
          prompt: "Which method sets up a newly created object's attributes?",
          options: ["__str__", "__init__", "__setup__", "__new__"],
          correctIndex: 1,
          explanation: "__init__ runs automatically when an instance is created and is where instance variables are usually assigned.",
          timestampSeconds: 38855,
        },
        {
          prompt: "What does the @property decorator let a class do?",
          options: [
            "Make an attribute readable like a normal value while still running method logic such as validation",
            "Store attributes in a database",
            "Prevent any code from reading the value",
            "Turn a method into a module",
          ],
          correctIndex: 0,
          explanation: "A property looks like attribute access to the outside but executes a method, letting you control how values are read or set.",
          timestampSeconds: 40655,
        },
      ],
    },
    {
      title: "Et Cetera: Sets, Unpacking & Type Hints",
      summary:
        "Round out your Python toolkit: sets for fast membership tests, *args and **kwargs, map and filter, enumerate, generators, type hints and command-line arguments.",
      startSeconds: CS50_BREAKS[5],
      endSeconds: CS50_BREAKS[6],
      keyPoints: [
        "A set stores unique, unordered elements and checks membership in constant time on average.",
        "*args collects extra positional arguments into a tuple; **kwargs collects keyword arguments into a dictionary.",
        "enumerate(items) yields index-value pairs, and zip(a, b) pairs items from two sequences.",
        "Type hints document expected types and can be checked with tools like mypy, without changing runtime behaviour.",
        "The argparse module builds friendly command-line interfaces with help text and validation.",
      ],
      keyTerms: [
        { term: "Set", definition: "An unordered collection of unique elements that supports fast membership tests and set operations." },
        { term: "*args / **kwargs", definition: "Parameters that collect extra positional or keyword arguments into a tuple or dictionary." },
        { term: "Type hint", definition: "Optional annotation of a value's expected type, such as name: str, used by editors and checkers." },
      ],
      quiz: [
        {
          prompt: "Which statement describes a Python set?",
          options: [
            "An ordered, indexable collection that allows duplicates",
            "An unordered collection of unique elements with fast membership tests",
            "A key-value mapping like a dictionary",
            "A fixed-length array of numbers",
          ],
          correctIndex: 1,
          explanation: "Sets keep only unique items and are hashed, so checking 'x in my_set' is very fast and duplicates vanish.",
          timestampSeconds: 49127,
        },
        {
          prompt: "What does enumerate(items) give you while looping?",
          options: [
            "Only the values, sorted",
            "Both the index and the value for each item",
            "A count of how many times each item appears",
            "A reversed copy of the list",
          ],
          correctIndex: 1,
          explanation: "enumerate yields (index, value) pairs, which removes the need to maintain a manual counter variable.",
          timestampSeconds: 50327,
        },
      ],
    },
  ],
  placement: [
    {
      lessonIndex: 0,
      prompt: "What is the result of type(42) in Python?",
      options: ["<class 'int'>", "<class 'str'>", "<class 'float'>", "<class 'number'>"],
      correctIndex: 0,
      explanation: "42 is an integer, so type(42) returns <class 'int'>.",
    },
    {
      lessonIndex: 1,
      prompt: "Which loop is the natural choice when you don't know in advance how many iterations you'll need?",
      options: ["for loop", "while loop", "range loop", "switch loop"],
      correctIndex: 1,
      explanation: "A while loop keeps running as long as its condition is true, which suits unknown iteration counts.",
    },
    {
      lessonIndex: 3,
      prompt: "What does pytest do?",
      options: [
        "Formats Python source code",
        "Discovers and runs test functions and reports which pass or fail",
        "Installs third-party packages",
        "Converts Python to JavaScript",
      ],
      correctIndex: 1,
      explanation: "pytest finds functions named test_*, runs their assertions and summarises the results.",
    },
    {
      lessonIndex: 5,
      prompt: "In Python, what is a class?",
      options: [
        "A blueprint for creating objects that bundles data and behaviour together",
        "A list of functions stored in a module",
        "A type of loop that runs once per file",
        "A reserved keyword for importing packages",
      ],
      correctIndex: 0,
      explanation: "A class defines what objects of that type contain and can do; each object is an instance of the class.",
    },
  ],
};

export const SEED_COURSES: SeedCourse[] = [python, git, sql, ml, figma, react, cs50p];

/** Folder name in the local filesystem for generated OG images (not used at runtime). */
export const SEED_COURSE_COUNT = SEED_COURSES.length;
