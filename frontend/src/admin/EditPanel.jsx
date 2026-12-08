import { useState } from "react";

import './editPanel.css';

export default function EditPanel({setSelectedDesign , selectedDesign}){
    
    const [isChanged, setIsChanged] = useState(false);

    const typeOfWear = [
        {id:1 , value: 'Casual Wear'},
        {id:2 , value: 'Party Wear'},
        {id:3 , value: 'Office Wear'},
    ];

    const banner = [
        {id:1 , banner: 'None'},
        {id:2 , banner: 'NEW'},
        {id:3 , banner: 'BEST SELLER'},
    ];

    const handleChanges = (e) => {
        const {name , value} = e.target;
        setSelectedDesign((prev) => ({...prev , [name]: value}));
        setIsChanged(true);
    }

    const handleChnageDesignDetails = () => {
        if(isChanged){
            alert('Design details changed successfully');
            setIsChanged(false);
        }
    }

    const handleRemove = () => {
        setSelectedDesign(null);
        setIsChanged(false);
    }

    return <div className='edited-content-box'>
        <label htmlFor="edit-designName">Design name : </label>
        <input 
            id="edit-designName"
            name="name"
            type="text" 
            value={selectedDesign.name}
            onChange={handleChanges}
        />
        <br />

        <label htmlFor="edit-designType">Design Type : </label>
        <select 
            name="type" 
            id="edit-designType" 
            value={selectedDesign.type}
            onChange={handleChanges}>
            {typeOfWear.map((type) => (
                <option 
                    key={type.id} 
                    value={type.value}
                >{type.value}
                </option>
            ))}
        </select>
        <br />

        <label htmlFor="edit-price">Price : </label>
        <div>
            <span>Rs. </span>
            <input 
                id="edit-price"
                name='price' 
                type="number" 
                value={selectedDesign.price}
                onChange={handleChanges}
            />
        </div>
        <br />

        <label htmlFor="edit-banner">Banner : </label>
        <select 
            name="banner" 
            id="edit-banner"
            value={selectedDesign.banner}
            onChange={handleChanges}
        >
            {banner.map((b) => (
                <option key={b.id} value={b.banner}>{b.banner}</option>
            ))}
        </select><br />

        {/* Button Field */}
        <div className="button-box">
            <button className='change-btn' onClick={handleChnageDesignDetails}>Change</button>
            <button className='remove-btn' onClick={handleRemove}>Remove</button>
        </div>
    </div>
}