# 🔧 Deployment Workflow Overview

We use **GitHub Actions** to automate Docker builds and deploy the Playground app across various environments using a **branch-based deployment strategy**.

---

## 🚀 Main Branch — Docker Build & Client VM Deployment

The `main` branch is responsible for internal client deployments.

### 🐳 Docker Image & VM Deployment

- **Target:** Internal Client VMs (including QA VMs like QAVM2)
- **GitHub Action:** Docker build to trigger manually based on workflow dispatch
- **Build File:** `ci.yaml`
- **Branch:** `main`

> ✅ **Tag Usage:**
>
> - Use the `main` branch for building the Docker image with the `latest` tag.
> - For feature-specific Docker image builds (e.g., previews, testing), use a branch like `feat/main-playground-upgrades`.

### 🔧 API Endpoint Configuration

Set the appropriate `REACT_APP_API_ENDPOINT` environment variable:

- **Dev/Test VM:**  
  `REACT_APP_API_ENDPOINT=https://dev-llm.hachiai.com/slm/v1`
- **Production VM:**  
  `REACT_APP_API_ENDPOINT=https://llm.hachiai.com/slm/v1`

---

## 🚧 Development Deployment Notes

Use the Docker build action manually when:

- Deploying to custom or internal client VMs.
- Deploying to QA or Prod environments outside the standard release flow.
- Ensuring the correct branch, tag, and environment values are set in the workflow.

---

## 🌐 Release Branch — Hosted Deployments to Dev & Prod

The `release` branch handles hosted deployments via Google Cloud Storage Buckets.

### 🧪 Dev Playground Deployment

- **URL:** https://dev-playground.hachiai.com/
- **GitHub Action:** _Deploy to Dev Google Storage Bucket_
- **Build File:** `build.yaml`
- **Branch:** `release`

### 🚢 Production Playground Deployment

- **URL:** https://playground.hachiai.com/
- **GitHub Action:** _Deploy to Prod Google Storage Bucket_
- **Build File:** `prod_build.yaml`
- **Branch:** `release`

### 🔧 API Endpoint Setup

Ensure the correct `REACT_APP_API_ENDPOINT` is configured:

- In `.env` files.
- In related GitHub Actions YAML files (`build.yaml`, `prod_build.yaml`, `ci.yaml`).

---

## 🗂️ Workflow File Summary

| Workflow File     | Description                                   |
| ----------------- | --------------------------------------------- |
| `ci.yaml`         | Docker image build & deployment to client VMs |
| `build.yaml`      | Deployment to Dev environment via GCP bucket  |
| `prod_build.yaml` | Deployment to Production via GCP bucket       |

---

## ✅ Final Notes

- Always verify that environment-specific variables are accurate before running deployments.
- Use `workflow_dispatch` to manually trigger Docker builds for VM-based deployments with custom tags (`latest`, `qa`, etc.).
- Use the `main` branch for production-ready Docker image builds with the `latest` tag.
- Use feature branches like `feat/main-playground-upgrades` for previewing and testing image builds before merging to `main`.
- Keep CI/CD pipeline configurations organized and modular for easier maintenance and scaling.

# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.
