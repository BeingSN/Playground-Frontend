<div className="">
  <div className="p-4 rounded-md  shadow-md w-full">
    <div className=" rounded-md shadow ">
      <table className="w-full text-left border-separate border-spacing-y-2">
        <thead>
          <tr>
            <th className="px-4 py-2 text-gray-600">Prompts</th>
            <th className="px-4 py-2 text-gray-600">Column</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <React.Fragment key={index}>
              {/* Main row with prompt and column input */}
              <tr className="hover:bg-gray-50">
                <td className="px-4 py-2 flex items-center text-gray-800">
                  <button
                    onClick={() => handleDeleteItem(index)}
                    className="bg-red-500 text-white rounded-full p-1 mr-2"
                  >
                    <FaMinusCircle size={12} /> {/* Smaller size */}
                  </button>
                  <input
                    type="text"
                    value={item.prompt}
                    onChange={(e) =>
                      handleInputChange(index, "prompt", e.target.value)
                    }
                    className="border p-2 w-full"
                    // placeholder="Enter prompt"
                    placeholder={
                      item.isTablePrompt ? "Enter Table Prompt" : "Enter Prompt"
                    }
                  />
                </td>
                <td className="px-4 py-2">
                  <input
                    type="text"
                    value={item.column}
                    onChange={(e) =>
                      handleInputChange(index, "column", e.target.value)
                    }
                    className="border p-2 w-full"
                    placeholder={
                      item.isTablePrompt ? "Enter Table Column" : "Enter Column"
                    }
                  />
                </td>
              </tr>

              {/* Show "Add Sub Prompt" only for table prompts */}
              {item.isTablePrompt && (
                <tr>
                  <td colSpan="2" className="text-center">
                    <button
                      onClick={() => handleAddSubPrompt(index)}
                      className="text-blue-500 hover:underline"
                    >
                      + Add Sub Prompt
                    </button>
                  </td>
                </tr>
              )}

              {/* Add nested rows for children (sub-table) */}
              {item.children &&
                item.children.map((child, childIndex) => (
                  <tr key={childIndex} className="hover:bg-gray-50">
                    <td className="pl-12 py-2 text-gray-800">
                      <button
                        onClick={() =>
                          handleDeleteItem(index, true, childIndex)
                        }
                        className="bg-red-500 text-white text-sm rounded-full p-1 mr-2"
                      >
                        <FaMinusCircle size={12} /> {/* Smaller size */}
                      </button>

                      <input
                        type="text"
                        value={child.prompt}
                        onChange={(e) =>
                          handleInputChange(
                            index,
                            "prompt",
                            e.target.value,
                            true,
                            childIndex
                          )
                        }
                        className="border p-2 w-full"
                        placeholder="Enter child prompt"
                      />
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="text"
                        value={child.column}
                        onChange={(e) =>
                          handleInputChange(
                            index,
                            "column",
                            e.target.value,
                            true,
                            childIndex
                          )
                        }
                        className="border p-2 w-full"
                        placeholder="Enter child column"
                      />
                    </td>
                  </tr>
                ))}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>

    {/* Button section */}
    <div className="flex items-center justify-between mt-4">
      <div className="flex gap-2">
        <button
          onClick={() => handleAddItem(-1)}
          className="text-blue-500 hover:underline"
        >
          + Add Row
        </button>
        <button
          onClick={() => {
            const updatedItems = [...items];
            updatedItems.push({
              prompt: "",
              column: "",
              showIcon: false,
              children: [],
              isTablePrompt: true, // Mark it as a table prompt
            });
            setItems(updatedItems);
          }}
          className="text-blue-500 hover:underline"
        >
          + Add Table
        </button>
      </div>
      <div className="flex gap-4">
        <button
          onClick={handleClear}
          className="px-4 py-2 bg-black text-white rounded-md"
        >
          Clear
        </button>
        {/* <button className="px-4 py-2 bg-purple-500 text-white rounded-md">
        Results
      </button> */}
        <button
          onClick={() => generatePromptSqlQuery(items)}
          className="px-4 py-2 bg-amber-500 text-white rounded-md hover:bg-amber-600"
        >
          Generate Query
        </button>
        <button
          onClick={handleSubmit}
          className={`px-4 py-2 rounded-md text-white ${
            loading
              ? "bg-blue-400 cursor-not-allowed"
              : "bg-blue-600 hover:bg-blue-500"
          }`}
          disabled={loading}
        >
          {loading ? "Executing..." : "Execute"}
        </button>

        <ParentTableSqlGenerator
          isOpen={isModalOpen}
          closeModal={closeModal}
          item={items}
        />
      </div>
    </div>
  </div>

  {/* with new state  */}
  {traceIdResponse.map(({ traceId, data }, index) => {
    const { status, value, request_response, query, files, step } = data;
    // debugger;
    const fulfilledData =
      status === "fulfilled" && request_response?.result?.response;

    return (
      <TraceIdTable
        key={traceId}
        index={index}
        traceId={traceId}
        status={status}
        step={step}
        value={value}
        query={query} // Pass the query directly
        fulfilledData={fulfilledData} // Pass the fulfilled data
        files={files}
        traceIdResponse={traceIdResponse}
        setTraceIdResponse={setTraceIdResponse}
        data={data}
      />
    );
  })}
</div>;
