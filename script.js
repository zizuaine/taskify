const todobtn = document.getElementById("todoAddBtn");
const inProgressbtn = document.getElementById("InProgressAddBtn");
const onHoldbtn = document.getElementById("onHoldAddBtn");
const donebtn = document.getElementById("doneAddBtn");

let data = [];

// Drag and drop variables
let draggedTask = null;
let draggedFromColumn = null;

try {
    const file = localStorage.getItem("data");
    data = file ? JSON.parse(file) : [];
} catch (err) {
    console.error("error parsing localStorage data:", err);
    data = [];
}

function saveData() {
    localStorage.setItem("data", JSON.stringify(data));
}
//initialize data structure if empty
if (data.length === 0) {
    data = [
        { column: "todo", todo: [] },
        { column: "InProgress", todo: [] },
        { column: "onHold", todo: [] },
        { column: "done", todo: [] },
    ];
    saveData();
}

function deleteAllTasks(column) {
    const col = data.find(c => c.column === column);
    if (!col) {
        return
    }

    col.todo = [];
    saveData();
    render();
}

function deleteCompletedTasks(column) {
    const col = data.find(c => c.column === column);
    if (!col) {
        return
    }

    col.todo = col.todo.filter(task => !task.completed);
    saveData();
    render();

}

function initializeDropdown() {
    const columns = ["todo", "InProgress", "onHold", "done"];

    columns.forEach(column => {
        const columnElement = document.querySelector(`[data-column="${column}"]`);

        if (!columnElement) {
            console.error(`Column element not found for: ${column}`);
            return;
        }

        const optionContainer = columnElement.querySelector(".option-container");
        if (!optionContainer) {
            console.error(`Option container not found for: ${column}`);
            return;
        }

        const option = optionContainer.querySelector(".option");
        const dropdown = optionContainer.querySelector(".dropdown-menu");
        if (!option || !dropdown) {
            console.error(`Option or dropdown not found for: ${column}`);
            return;
        }

        option.addEventListener("click", function (e) {
            e.stopPropagation(); //prevent bubbling to document

            //closes all other dropdowns
            document.querySelectorAll(".dropdown-menu").forEach(menu => {
                if (menu !== dropdown) menu.classList.remove("show");
            });

            dropdown.classList.toggle("show")
        });

        //clicks inside the dropdown
        dropdown.addEventListener("click", (e) => {
            e.stopPropagation(); // prevent auto-close immediately
            const optionText = e.target.textContent.trim();

            if (optionText === "Delete All Tasks") {
                console.log(`Deleting all tasks from ${column}`);
                deleteAllTasks(column);
            } else if (optionText === "Delete Completed") {
                console.log(`Deleting completed tasks from ${column}`);
                deleteCompletedTasks(column);
            }

            dropdown.classList.remove("show")
        });
    });

    document.addEventListener("click", () => {
        document.querySelectorAll(".dropdown-menu").forEach(menu => {
            menu.classList.remove("show");
        });
    });

};

function initializeDragandDrop() {
    const columns = document.querySelectorAll(".column");

    columns.forEach(column => {
        column.addEventListener("dragover", handleDragOver);
        column.addEventListener("dragenter", handleDragEnter);
        column.addEventListener("drop", handleDrop);
        column.addEventListener("dragleave", handleDragLeave);
    });
}

function handleDragOver(e) {
    e.preventDefault(); // allow dropping
    e.dataTransfer.dropEffect = "move";
}

function handleDragEnter(e) {
    e.preventDefault();
    const column = e.currentTarget;
    if (column.classList.contains("column")) {
        column.classList.add("drag-over");
    }
}

function handleDragLeave(e) {
    const column = e.currentTarget;
    const rect = column.getBoundingClientRect();
    const x = e.clientX;
    const y = e.clientY;

    // Only remove class if mouse is actually outside the column
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
        column.classList.remove("drag-over");
    }
}


function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();

    const column = e.currentTarget;
    column.classList.remove('drag-over');
    const targetColumn = column.dataset.column;

    console.log('Drop detected!');
    console.log('Target column:', targetColumn);
    console.log('Dragged task:', draggedTask);
    console.log('From column:', draggedFromColumn);


    if (draggedTask && draggedFromColumn && targetColumn !== draggedFromColumn) {
        console.log('Moving task between columns...');
        moveTaskBetweenColumns(draggedTask, draggedFromColumn, targetColumn);
    } else {
        console.log('Drop conditions not met');
    }

    // Clean up - forget what we were dragging
    draggedTask = null;
    draggedFromColumn = null;
}

function moveTaskBetweenColumns(task, fromColumn, toColumn) {
    const sourceCol = data.find(c => c.column === fromColumn);
    const taskIndex = sourceCol.todo.findIndex(t => t.id === task.id)

    if (taskIndex > -1) {
        sourceCol.todo.splice(taskIndex, 1);
    }

    const targetCol = data.find(c => c.column === toColumn);
    targetCol.todo.push(task);

    saveData();
    render();
}

function addTask(column) {

    const col = data.find(c => c.column === column);
    if (!col) return;

    let id = col.todo.length > 0 ? col.todo[col.todo.length - 1].id + 1 : 1;

    const newTask = {
        id,
        title: "",
        duedate: "",
        completed: false,
    }

    col.todo.push(newTask);
    saveData();
    render();
}

function taskComponent(task, column) {
    const columnElement = document.querySelector(`[data-column="${column}"]`);
    const columnContainer = columnElement ? columnElement.querySelector(".cardContainer") : null;

    if (!columnContainer) {
        console.error(`could not find the container for column: ${column}`)
        return;
    }

    const card = document.createElement("div")
    card.classList.add("card");
    card.setAttribute("draggable", "true");
    card.dataset.taskId = task.id;
    card.dataset.column = column;

    card.addEventListener("dragstart", function (e) {
        console.log('Drag started for task:', task.title);

        draggedTask = task;
        draggedFromColumn = column;
        card.classList.add("dragging");

        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", task.id.toString());
    });

    card.addEventListener("dragend", function (e) {
        card.classList.remove("dragging")

        document.querySelectorAll(".column").forEach(col => {
            col.classList.remove("drag-over");
        });
    });

    const mainContentDiv = document.createElement("div");
    mainContentDiv.classList.add("card-content");

    //creating a checkbox
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.classList.add("checkbox", column)

    checkbox.addEventListener("change", function (e) {
        e.stopPropagation();
        task.completed = !task.completed;
        saveData();
        render()
    })
    checkbox.checked = task.completed;

    const titleSpan = document.createElement("span");
    titleSpan.classList.add("titleSpan")
    if (task.completed) {
        titleSpan.classList.add("completed")
    }


    //adding a task
    if (!task.title) {
        const titleInput = document.createElement("input");
        titleInput.type = "text";
        titleInput.placeholder = " enter task here";
        titleInput.classList.add("title-input");

        titleInput.addEventListener("keydown", function (e) {
            e.stopPropagation();
            if (e.key === "Enter" && titleInput.value.trim() !== "") {
                task.title = titleInput.value.trim();
                saveData();
                render();
            }
        });
        titleSpan.append(titleInput);
    } else {
        titleSpan.innerHTML = task.title;
        titleSpan.addEventListener("click", function () {
            const inputfield = document.createElement("input");
            inputfield.type = "text"
            inputfield.value = task.title;
            inputfield.classList.add("edit-input")

            titleSpan.replaceWith(inputfield);
            inputfield.focus();

            inputfield.addEventListener("keydown", function (e) {
                if (e.key === "Enter" && inputfield.value.trim() !== "") {
                    task.title = inputfield.value.trim();
                    saveData();
                    render();
                }
            });

            inputfield.addEventListener("blur", function () {
                if (inputfield.value.trim() !== "") {
                    task.title = inputfield.value.trim();
                }
                saveData();
                render();
            })
        })
    };


    //adding a duedate
    const dateContainer = document.createElement("div");
    dateContainer.classList.add("date-container");

    const calendarIcon = document.createElement("span");
    calendarIcon.classList.add("calendar-icon");
    calendarIcon.innerHTML = `
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="#e74c3c" width="16" height="16">
            <rect x="3" y="6" width="18" height="15" rx="2" ry="2" fill="none" stroke="#e74c3c" stroke-width="2"/>
            <rect x="3" y="6" width="18" height="4" rx="2" ry="2" fill="#e74c3c"/>
            <line x1="7" y1="2" x2="7" y2="8" stroke="#e74c3c" stroke-width="2" stroke-linecap="round"/>
            <line x1="17" y1="2" x2="17" y2="8" stroke="#e74c3c" stroke-width="2" stroke-linecap="round"/>
            <circle cx="8" cy="14" r="1" fill="#666"/>
            <circle cx="12" cy="14" r="1" fill="#666"/>
            <circle cx="16" cy="14" r="1" fill="#666"/>
            <circle cx="8" cy="17" r="1" fill="#666"/>
            <circle cx="12" cy="17" r="1" fill="#666"/>
        </svg>
    `;

    const duedateInput = document.createElement("input");
    duedateInput.type = "date";
    duedateInput.classList.add("date-input")
    duedateInput.value = task.duedate || "";

    const dateDisplay = document.createElement("span");
    dateDisplay.classList.add("date-display")

    function updateDateDisplay() {
        if (task.duedate) {
            dateDisplay.textContent = task.duedate;
            dateDisplay.style.display = "inline";
            duedateInput.style.display = "none";
        } else {
            dateDisplay.style.display = 'none';
            duedateInput.style.display = 'inline';
        }
    }

    //edit date
    dateDisplay.addEventListener("click", function () {
        dateDisplay.style.display = "none";
        duedateInput.style.display = "inline"
        duedateInput.focus();
    });

    duedateInput.addEventListener("blur", function () {
        if (duedateInput.value) {
            const date = new Date(duedateInput.value);
            const format = { month: "short", day: "numeric", year: "numeric" };
            task.duedate = date.toLocaleDateString("en-US", format);
            saveData();
        }
        updateDateDisplay();
    });
    updateDateDisplay(); //initialize display

    dateContainer.append(calendarIcon, dateDisplay, duedateInput)

    mainContentDiv.append(checkbox, titleSpan)
    card.append(mainContentDiv, dateContainer);
    columnContainer.append(card);

};


todobtn.addEventListener("click", function () {
    addTask("todo");
});

inProgressbtn.addEventListener("click", function () {
    addTask("InProgress");
});

onHoldbtn.addEventListener("click", function () {
    addTask("onHold");
});

donebtn.addEventListener("click", function () {
    addTask("done");
});

function render() {
    //clear all old DOM cards
    const allCardContainers = document.querySelectorAll(".cardContainer");
    allCardContainers.forEach(cardContainer => {
        cardContainer.innerHTML = "";
    });

    //render DOM from data array
    data.forEach(columnData => {
        columnData.todo.forEach(todoData => {
            taskComponent(todoData, columnData.column)
        });
    });
};

document.addEventListener("DOMContentLoaded", function () {
    render();
    initializeDropdown();
    initializeDragandDrop();
}); 