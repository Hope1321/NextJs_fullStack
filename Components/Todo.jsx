"use client";
import React from "react";

const Todo = ({ todo, onDelete, onToggle }) => {
  return (
    <tr className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 border-gray-200">
      {/* ID */}
      <th
        scope="row"
        className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap dark:text-white"
      >
        {todo._id.slice(-5)} {/* last 5 chars for clean display */}
      </th>

      {/* Title */}
      <td className="px-6 py-4">{todo.title}</td>

      {/* Description */}
      <td className="px-6 py-4">{todo.description}</td>

      {/* Status */}
      <td className="px-6 py-4">
        <span
          className={`px-3 py-1 rounded text-white text-sm ${
            todo.status ? "bg-green-600" : "bg-yellow-600"
          }`}
        >
          {todo.status ? "Completed" : "Pending"}
        </span>
      </td>

      {/* Actions */}
      <td className="px-6 py-4 flex gap-2">
        <button
          onClick={() => onDelete(todo._id)}
          className="py-2 px-4 bg-red-600 text-white rounded hover:bg-red-700"
        >
          Delete
        </button>

        <button
          onClick={() => onToggle(todo._id, !todo.status)}
          className="py-2 px-4 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          {todo.status ? "Undo" : "Done"}
        </button>
      </td>
    </tr>
  );
};

export default Todo;
