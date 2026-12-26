<<<<<<< HEAD
HEAD
# Ride_dapp-Blockchain-and-cryptography-project
For this project I create a website for booking ride and car ( This have some same function with Be, Grab, GSM, Uber,...) . But it have the diffirent way for managing money of user and driver that is by blockchain, it connect with demo wallet is Metamask. And in this project we use demo coin is ETH. 

# Sample Hardhat 3 Project (`node:test` and `viem`)

This project showcases a Hardhat 3 project using the native Node.js test runner (`node:test`) and the `viem` library for Ethereum interactions.

To learn more about Hardhat 3, please visit the [Getting Started guide](https://hardhat.org/docs/getting-started#getting-started-with-hardhat-3). To share your feedback, join our [Hardhat 3](https://hardhat.org/hardhat3-telegram-group) Telegram group or [open an issue](https://github.com/NomicFoundation/hardhat/issues/new) in our GitHub issue tracker.

## Project Overview

This example project includes:

- A simple Hardhat configuration file.
- Foundry-compatible Solidity unit tests.
- TypeScript integration tests using [`node:test`](https://nodejs.org/api/test.html), the new Node.js native test runner, and [`viem`](https://viem.sh/).
- Examples demonstrating how to connect to different types of networks, including locally simulating OP mainnet.

## Usage

### ChainRide Admin Node.js API

The project includes a dependency-free Node.js admin API with a layered structure:

```text
backend/src/routes       -> HTTP routes
backend/src/controllers  -> request/response handling
backend/src/services     -> admin business logic
backend/src/models       -> JSON persistence and audit log
```

Start it from the repository root:

```shell
cd backend
npm start
```

The API listens on `http://127.0.0.1:4000` by default. Available endpoints are:
`GET /api/health`, `GET /api/admin/overview`, `GET /api/admin/drivers`,
`GET /api/admin/rides`, `GET /api/admin/complaints`,
`GET /api/admin/emergencies`, `GET /api/admin/auditLogs`, and
`POST /api/admin/audit`.

The frontend admin page calls the overview endpoint. Blockchain actions remain
wallet-signed in MetaMask on Sepolia; the backend never receives or stores a private key.

### Authentication and authorization

The API uses signed Bearer tokens. Login with `POST /api/auth/login`:

```json
{ "username": "admin", "password": "Admin123" }
```

Default local accounts are `admin / Admin123` with role `admin` and
`viewer / Viewer123` with role `viewer`. Set `AUTH_SECRET`,
`AUTH_ADMIN_PASSWORD`, and `AUTH_VIEWER_PASSWORD` environment variables before
using the API outside local development. All `/api/admin/*` resources require
the `admin` role. Use
`GET /api/auth/me` to inspect the current token and `POST /api/auth/logout` to
finish a client session (the client must delete its token).

Postman files are in `postman/`:

1. Import `ChainRide-Admin.postman_collection.json`.
2. Import and activate `ChainRide-Admin.postman_environment.json`.
3. Run **Login admin** first; its test script saves the Bearer token.
4. Run **Current user**, **Admin overview**, **Drivers**, and **Create audit log**.

The collection includes the Authorization header on protected requests.

### Running Tests

To run all the tests in the project, execute the following command:

```shell
npx hardhat test
```

You can also selectively run the Solidity or `node:test` tests:

```shell
npx hardhat test solidity
npx hardhat test nodejs
```

### Make a deployment to Sepolia

This project includes an example Ignition module to deploy the contract. You can deploy this module to a locally simulated chain or to Sepolia.

To run the deployment to a local chain:

```shell
npx hardhat ignition deploy ignition/modules/Counter.ts
```

To run the deployment to Sepolia, you need an account with funds to send the transaction. The provided Hardhat configuration includes a Configuration Variable called `SEPOLIA_PRIVATE_KEY`, which you can use to set the private key of the account you want to use.

You can set the `SEPOLIA_PRIVATE_KEY` variable using the `hardhat-keystore` plugin or by setting it as an environment variable.

To set the `SEPOLIA_PRIVATE_KEY` config variable using `hardhat-keystore`:

```shell
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
```

After setting the variable, you can run the deployment with the Sepolia network:

```shell
npx hardhat ignition deploy --network sepolia ignition/modules/Counter.ts
```
c068386 (Source code)
=======
# Ride_dapp-Blockchain-and-cryptography-project
For this project I create a website for booking ride and car ( This have some same function with Be, Grab, GSM, Uber,...) . But it have the diffirent way for managing money of user and driver that is by blockchain, it connect with demo wallet is Metamask. And in this project we use demo coin is ETH. 
>>>>>>> 3077aea6ed42c62b8e308abae3c35eb696b8ccaa
