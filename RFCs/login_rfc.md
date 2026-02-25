# Login / Create New Account

### Objective:
Implement a passwordless login/create user system:
- If a user already has an account in the system, they just have to go to the login page and enter their username. The system checks the backend to see if the username exists, if it does then the user logs in and sees only the receipts that they are a part of. If the username doesn’t exist, an error message pops up that says User (username) doesn’t exist.

- If a user is creating an account, they go to the create user page and enter their preferred name and username. Usernames must be unique so if their entered username is already taken, the system returns an error message saying User with username (username) already exists.

### Implementation:
The user login flow is split across 3 different components to keep responsibilities separated.
- **LoginPage**: This serves as the entry point and manages which view is active (create new user or login). Once either form succeeds, it stores the user object in sessionStorage and redirects to the homepage.
- **LoginForm**: Handles authentication for existing users. It takes in a username input and sends a GET_USER_BY_USERNAME query.
- **CreateUserForm**: Handles new user registration. It takes in a name and username input and sends a CREATE_USER mutation.

### Out of scope:
**Passwords**: We handle logging in with only a username, so the users are stored in the database as names and usernames. 

### Trade-offs
**Security**: Because our login system only requires usernames, anyone could potentially log in as anyone, as long as they know the user’s username.

<br><img src="images/Login_Sequence_Diagram.jpg" width=700><br>