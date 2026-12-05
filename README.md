# Microservices on Minikube

This project deploys the existing User, Product, Order, and Gateway Node.js services to a local Minikube Kubernetes cluster. The original Dockerfiles and Docker Compose setup are retained; Kubernetes manifests and local build steps are added for the assignment.

## Assignment coverage

| Requirement | Implementation |
|---|---|
| Four Deployments | `deployments/` contains one Deployment per service |
| Requests, limits, environment and health probes | Each Deployment specifies these settings |
| Discovery and service ports | `services/` contains four `ClusterIP` Services; Kubernetes DNS names match the gateway URLs |
| Minikube deployment | Build images inside Minikube, then apply the manifests with `kubectl` |
| Connectivity evidence | Test the Gateway routes and inspect Gateway and backend logs |
| Submission evidence | Save the three requested screenshots under `screenshots/` as described below |

## Cost and local-only boundary

All Kubernetes resources in these instructions run on your computer. They do not create cloud resources, load balancers, or paid registry accounts. The application uses locally built images and does not publish them to a registry.

Starting Minikube consumes local CPU, memory, and disk space. Building the images downloads the public `node:20-alpine` base image and npm packages. There is no charge from Minikube or Kubernetes, but a metered Internet connection could charge for data transfer. Check that before building if your connection has a data cap. Stop here if downloads may incur a cost.

## Prerequisites

- Docker Desktop with its Linux container engine running
- Minikube and `kubectl` installed
- Git is optional when working from a ZIP copy
- PowerShell for the commands below

Confirm the tools and Docker engine are available:

```powershell
minikube version
kubectl version --client
docker info
```

## Start a local cluster

Use the Docker driver. This keeps Kubernetes on the local machine and avoids cloud providers:

```powershell
minikube start --driver=docker --cpus=2 --memory=2200 --disk-size=20g
kubectl config current-context
```

The current context should be `minikube`.

## Build service images inside Minikube

Build the images in Minikube's image store so the cluster does not need a remote application registry:

```powershell
minikube image build --tag microservices-task/user-service:local .\Microservices\user-service
minikube image build --tag microservices-task/product-service:local .\Microservices\product-service
minikube image build --tag microservices-task/order-service:local .\Microservices\order-service
minikube image build --tag microservices-task/gateway-service:local .\Microservices\gateway-service
```

The build uses the existing Dockerfiles. Each image is tagged in its Deployment and uses `imagePullPolicy: IfNotPresent`.

## Apply Kubernetes manifests

Run these commands from the repository root:

```powershell
kubectl apply -f .\deployments\
kubectl apply -f .\services\
kubectl get deployments
kubectl get services
kubectl get pods -o wide
```

Wait until all four pods show `Running` and `1/1` ready. Check rollout status if needed:

```powershell
kubectl rollout status deployment/user-service
kubectl rollout status deployment/product-service
kubectl rollout status deployment/order-service
kubectl rollout status deployment/gateway-service
```

All four Services are `ClusterIP`; they are reachable inside the cluster only. The gateway resolves `user-service`, `product-service`, and `order-service` through Kubernetes DNS.

## Test the Gateway and service communication

In one PowerShell window, forward a local port to the Gateway Service and leave the command running:

```powershell
kubectl port-forward service/gateway-service 3003:3003
```

In a second PowerShell window, check health and all three proxied routes:

```powershell
Invoke-RestMethod "http://localhost:3003/health"
Invoke-RestMethod "http://localhost:3003/api/users"
Invoke-RestMethod "http://localhost:3003/api/products"
Invoke-RestMethod "http://localhost:3003/api/orders"
```

Create an in-memory order through the Gateway, then confirm it appears in the order list:

```powershell
Invoke-RestMethod `
  -Method Post `
  -Uri "http://localhost:3003/api/orders" `
  -ContentType "application/json" `
  -Body '{"userId":1,"productId":1}' | ConvertTo-Json -Depth 5

Invoke-RestMethod "http://localhost:3003/api/orders"
```

The Order Service stores orders in memory, so created orders are cleared if its pod restarts.

## Inspect service communication

After running the Gateway requests, collect logs from the Gateway and its backend services:

```powershell
kubectl logs deployment/gateway-service --tail=30
kubectl logs deployment/user-service --tail=30
kubectl logs deployment/product-service --tail=30
kubectl logs deployment/order-service --tail=30
```

The Gateway logs its route and downstream service calls. Each backend logs the HTTP method and path it received.

## Required screenshots

Save genuine screenshots from the running Minikube cluster in `screenshots/` using these exact names:

1. `pods.png` — show `kubectl get pods -o wide` and `kubectl get services` with all four services ready.
2. `logs.png` — show Gateway forwarding messages and matching backend request logs.
3. `service-test.png` — show successful health, user, product, order, and order-creation results through the port-forwarded Gateway.

Do not use the existing Docker screenshots as Kubernetes evidence. They are retained as historical evidence of the original Docker implementation.

## Troubleshooting

- **Docker engine unavailable:** Start Docker Desktop, wait for its Linux engine to become ready, then retry `minikube start`.
- **Minikube cannot start:** Run `minikube status`; check that Docker Desktop has enough available memory and that hardware virtualization is enabled.
- **Pods show `ImagePullBackOff`:** The manifests expect locally built images. Confirm the four `minikube image build` commands completed and that each image tag matches the corresponding Deployment.
- **Pods are not ready:** Run `kubectl describe pod <pod-name>` and `kubectl logs deployment/<service-name>` to inspect probe failures or startup errors.
- **Gateway returns an error:** Check that all backend pods are ready, then inspect the Gateway and backend logs. Confirm the Service names and ports in `deployments/gateway-service.yaml` match the manifests in `services/`.
- **Port-forward fails:** Check that local port 3003 is free, then retry `kubectl port-forward service/gateway-service 3003:3003`.
- **Order list becomes empty:** Orders are held in memory and do not survive an Order Service restart.

## Stop the local cluster

When finished, stop Minikube to release its local resources:

```powershell
minikube stop
```

This stops the local cluster without deleting the project files or images.

## Submission package

The assignment requests a ZIP named `submission.zip` containing `deployments/`, `services/`, `screenshots/`, and this README. Create the ZIP only after all three real Minikube screenshots have been saved. The optional Ingress bonus is not included; the required services remain private `ClusterIP` Services as requested.
