# Login / Create New Account

### Objective:
Implement a passwordless login/create user system
- If a user already has an account in the system, they just have to go to the login page and enter their username. The system checks the backend to see if the username exists, if it does then the user logs in and sees only the receipts that they are a part of. If the username doesn’t exist, an error message pops up that says User (username) doesn’t exist. 
- If a user is creating an account, they go to the create user page and enter their preferred name and username. Usernames must be unique so if their entered username is already taken, the system returns an error message saying User with username (username) already exists.


<img src="images/Login_Sequence_Diagram.jpg" width=700><br>