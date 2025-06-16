# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

🔧 Deployment Workflow Overview:

We use GitHub Actions (ci.yml) to automate Docker builds and deploy the Playground app across different environments using a branch-based deployment strategy.

🛠️ main Branch — Docker Image Build & Client VM Deployment
The main branch is used to:

Build Docker images for internal client deployments.

Deploy to client virtual machines (VMs).

In the ci.yml GitHub Actions workflow:

You can manually trigger a Docker build using the workflow_dispatch event.

When deploying the main branch:

Use the latest tag for default VM deployments.

Use the qa tag when targeting QAVM2 or other QA-specific client VMs.

Be sure to set the correct API endpoint by updating the environment variable:

Use "Docker build to trigger manually based on workflow dispatch" for deployment to Vm's with specific tags and branch, for going to prod or testing vm's with seperate branch.

# For development:

REACT_APP_API_ENDPOINT=https://dev-llm.hachiai.com/slm/v1

# For production:

REACT_APP_API_ENDPOINT=https://llm.hachiai.com/slm/v1

🚀 release Branch — Hosted Deployments to Dev & Prod
The release branch is used to deploy the Playground app to public environments:

✅ Dev Playground → https://dev-playground.hachiai.com/

✅ Production Playground → https://playground.hachiai.com/

In the GitHub Actions workflow:

Use "Deploy to Dev Google Storage Bucket" to deploy to the Dev URL.

Use "Deploy to Prod Google Storage Bucket" to deploy to the Production URL.

Ensure the correct REACT_APP_API_ENDPOINT is set for dev or prod environments in the release branch in both env and yaml files.
